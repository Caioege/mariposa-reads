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
    ├── api/                   # Backend Node.js + Fastify + Prisma ORM (MySQL 8.0)
    ├── web/                   # React 19 + Vite + PWA mobile-first (protótipo & Fase 1)
    └── mobile/                # (Fase 3) React Native / Expo reaproveitando packages/*
```

**O que é reaproveitado 100% entre Web e React Native:**
- `packages/design-tokens` — paletas Meia-Noite e Papel, tipografia, raios, espaçamentos e `computeSpineMetrics()`.
- `packages/shared` — interfaces TypeScript, parsers de CSV (Goodreads/StoryGraph/Skoob), formatação de progresso, validação.
- `apps/api` — mesma API REST tipada para Web e App nativo.

---

## 2. Stack Recomendada

| Camada | Escolha | Motivo |
| --- | --- | --- |
| **Frontend Web (agora)** | React 19 + TypeScript + Vite + PWA | Leve, rápido, instalável na tela inicial do celular (`manifest.webmanifest`), ótimo hot-reload. |
| **App Nativo (futuro)** | Expo (React Native) | Reaproveita React/TS, `packages/*`, acesso fácil a câmera (ISBN), widgets e push notifications. |
| **Backend (Fase 1)** | Node.js + Fastify + Zod + Prisma ORM | Rápido, tipagem ponta a ponta, fácil de rodar local ou em containers pequenos gratuitos. |
| **Banco de Dados** | **MySQL 8.0** (já instalado localmente como `MySQL80`) | Relacional sólido, ótimo suporte a índices, JSON nativo para metadados flexíveis e fácil migração para cloud gratuita. |
| **Exportação de Cards** | HTML5 Canvas (Web) / `react-native-view-shot` ou Skia (Mobile) | Geração local em alta resolução sem erro de CORS nem custo de servidor. |
| **APIs de Livros** | BrasilAPI ISBN → Google Books → Open Library | Cobertura brasileira gratuita com cache persistido no MySQL. |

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
- **`UserBook` guarda a experiência pessoal:** status (`WANT_TO_READ`, `READING`, `READ`, `DNF`), formato (`PHYSICAL`, `EBOOK`, `AUDIOBOOK`), progresso (`currentPage`, `progressPct`), avaliação decimal `rating` (`0.5` a `5.0`), `readCount`, `isFavorite`, `favoriteRank` (Top 4!), e customização visual da lombada (`spineColor`, `spineAccent`).
- **`ReadingNote.spoilerPage`:** permite ocultar notas até que o leitor parceiro chegue naquela página no **Modo Casal**.
- **`Shelf` + `ShelfItem`:** prateleiras ordenáveis (`sortOrder`) com suporte a prateleiras padrão e customizadas ou compartilhadas.
- **`ImportJob`:** trilha de auditoria para importações (status, resumo de novos/atualizados/falhas, origem).
- **`ExternalConnection`:** preparado para sync real com **Hardcover** (GraphQL) sem acoplar credenciais na tabela `User`.

---

## 4. Como conectar no seu MySQL 8.0 local (Fase 1)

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

## 5. Opções Gratuitas de Hospedagem (quando quiser acessar de fora de casa)

1. **Uso pessoal/casal em casa:** rodar a API no próprio PC + MySQL local e acessar pelo celular na mesma rede Wi-Fi ou via **Tailscale** (gratuito, seguro, zero exposição pública).
2. **Nuvem gratuita (para compartilhar perfil e usar fora):**
   - Frontend (`apps/web`): **Vercel** ou **Cloudflare Pages** (grátis, SSL automático).
   - API (`apps/api`): **Render**, **Fly.io** ou **Koyeb** (tiers gratuitos/baixo custo).
   - MySQL gerenciado gratuito: **TiDB Cloud Serverless** ou **Aiven MySQL** (compatíveis com Prisma `provider = "mysql"`).
