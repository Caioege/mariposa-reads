# 05 — Arquitetura e Banco de Dados

## 1. Estratégia Web (PWA) → Mobile (React Native / Expo)

Para já entregar algo lindo no celular **hoje** e facilitar a transição para **iOS/Android nativo depois**, o projeto usa uma estrutura **monorepo com npm workspaces**:

```text
mariposa/
├── brand/                     # Logotipos e ícone oficiais (SVG)
├── docs/                      # Documentação viva
├── packages/
│   ├── design-tokens/         # Cores (dark/light), tipografia, espaçamento, cálculo de lombadas
│   └── shared/                # Tipos TypeScript, regras de negócio, parser CSV, dados mock
└── apps/
    ├── api/                   # Backend Node.js + Fastify 5 + Prisma ORM (MySQL 8.0) + SPA serving
    ├── web/                   # React 19 + Vite + PWA mobile-first + ícones autorais
    └── mobile/                # React Native / Expo (SDK 52) reaproveitando packages/*
```

**O que é reaproveitado 100% entre Web e React Native:**
- `packages/design-tokens` — paletas Meia-Noite e Papel, tipografia, raios, espaçamentos e `computeSpineMetrics()`.
- `packages/shared` — interfaces TypeScript, parsers de CSV (Goodreads/StoryGraph/Skoob), formatação de progresso, validação.
- `apps/api` — mesma API REST tipada para Web e App nativo.

---

## 2. Stack Recomendada

| Camada | Escolha | Motivo |
| --- | --- | --- |
| **Frontend Web** | React 19 + TypeScript + Vite + PWA | Leve, rápido, instalável na tela inicial do celular (`manifest.webmanifest`), 61 ícones SVG autorais. |
| **App Nativo** | Expo (React Native, SDK 52) | Reaproveita React/TS, `packages/*`, scanner nativo de câmera (ISBN) e estante de lombadas. |
| **Backend & Produção** | Node.js + Fastify 5 + Zod + Prisma ORM | API REST tipada com autenticação Bearer (`scrypt` + HMAC), isolamento por usuário e entrega unificada de `apps/web/dist`. |
| **Banco de Dados** | **MySQL 8.0** | Relacional sólido com índices, JSON para metadados flexíveis e migração direta para cloud (Railway / TiDB / Aiven). |
| **Cache de Capas** | L1 LRU em RAM + L2 disco (`apps/api/.cache/covers/`) | Proxy CORS-safe com `ETag`/`304`, header `X-Mariposa-Cache` e filtro contra GIFs transparentes (`< 1KB`). |
| **Exportação de Cards** | HTML5 Canvas (Web) | Geração local de PNGs em alta resolução (Story, Feed, X e Retrospectiva) sem CORS nem custo de servidor. |
| **APIs de Livros** | BrasilAPI ISBN → Google Books → Open Library | Cobertura brasileira gratuita com persistência automática das consultas no MySQL. |

---

## 3. Modelo de Dados — MySQL 8.0

O schema completo em Prisma está pronto em [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma).

```mermaid
erDiagram
    User ||--o{ UserBook : "possui na estante"
    User ||--o{ Shelf : "organiza"
    User ||--o{ ReadingSession : "registra"
    User ||--o{ ReadingNote : "escreve"
    User ||--o{ BuddyReadMember : "participa"
    User ||--o{ ImportJob : "executa"
    User ||--o{ ExternalConnection : "conecta"
    User ||--o{ AuthAccount : "OAuth Google/Apple"
    User ||--o{ FeedLike : "curte"
    User ||--o{ FeedComment : "comenta"

    Book ||--o{ UserBook : "referenciado em"
    Book ||--o{ BuddyRead : "lido junto"

    UserBook ||--o{ ReadingSession : "sessões"
    UserBook ||--o{ ReadingNote : "citações e notas"
    UserBook ||--o{ ShelfItem : "aparece em"
    Shelf ||--o{ ShelfItem : "contém"

    BuddyRead ||--o{ BuddyReadMember : "membros"
```

Principais decisões de modelagem:
- **`Book` separado de `UserBook`:** metadados do livro (título, autor, ISBN, páginas, capa, cor padrão da lombada) ficam compartilhados no catálogo, evitando duplicidade entre você e sua esposa.
- **`UserBook` guarda a experiência pessoal:** status (`WANT_TO_READ`, `READING`, `READ`, `DNF`), formato (`PHYSICAL`, `EBOOK`, `AUDIOBOOK`), progresso (`currentPage`, `progressPct`), avaliação decimal `rating` (`0.5` a `5.0`), `readCount`, `isFavorite`, `favoriteRank` (Top 4!), `reviewHasSpoiler` e customização visual da lombada (`spineColor`, `spineAccent`).
- **`AuthAccount`:** vincula identidades externas **Google** e **Sign in with Apple (iOS)** com validação RS256 JWKS.
- **`FeedLike` e `FeedComment`:** suporte a curtidas e comentários (com flag `hasSpoiler`) sobre resenhas, sessões de leitura e citações.
- **`ReadingNote.spoilerPage`:** permite ocultar notas até que o leitor parceiro chegue naquela página no **Modo Casal**.
- **`Shelf` + `ShelfItem`:** prateleiras ordenáveis (`sortOrder`) com suporte a prateleiras padrão e customizadas ou compartilhadas.
- **`ImportJob`:** trilha de auditoria para importações (status, resumo de novos/atualizados/falhas, origem).
- **`ExternalConnection`:** preparado para sync real com **Hardcover** (GraphQL) sem acoplar credenciais na tabela `User`.

---

## 4. Segurança, Isolamento & Deploy Unificado (`v1.0.0-beta`)

- **Autenticação obrigatória (`apps/api/src/lib/requestAuth.ts`):** todas as rotas privadas (`library`, `shelves`, `stats`, `feed`, `users`, `imports`, `books/hydrate-covers`) validam o header `Authorization: Bearer <token>` (HMAC SHA-256).
- **Isolamento multi-usuário:** os repositórios verificam propriedade (`ownerUserId`) em atualizações e exclusões de livros, notas e prateleiras; editar o perfil de outro usuário retorna `403`.
- **Servidor único de produção (`apps/api/src/server.ts`):** quando `apps/web/dist` existe e `SERVE_WEB !== 'false'`, a API Fastify entrega automaticamente o PWA estático com proteção contra path traversal e SPA fallback.

> Passo a passo completo de publicação (Cloudflare Tunnel ou Railway/Render) em [06-deploy-beta-fechado.md](06-deploy-beta-fechado.md).

---

## 5. Como conectar no seu MySQL 8.0 local

Na sua máquina o serviço **`MySQL80`** já está instalado e rodando. Quando for iniciar o backend:

1. Crie o banco de dados vazio no MySQL Workbench ou terminal:
   ```sql
   CREATE DATABASE mariposa CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. Copie `apps/api/.env.example` para `apps/api/.env` e ajuste usuário/senha locais:
   ```env
   DATABASE_URL="mysql://root:SUA_SENHA@localhost:3306/mariposa"
   ```
3. Instale e aplique o schema (dentro de `apps/api`):
   ```bash
   npx prisma migrate dev --name init
   ```

> **Segurança:** o arquivo `.env` já está no `.gitignore` para nunca vazar credenciais.

---

## 6. Opções de Hospedagem para Teste Fechado

Consulte o guia dedicado em [06-deploy-beta-fechado.md](06-deploy-beta-fechado.md) para publicar hoje com link HTTPS ou subir 24/7 na nuvem.
