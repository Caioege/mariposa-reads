# 05 — Arquitetura e Banco de Dados

## 1. Estrutura do Monorepo (Web PWA → Expo)

```text
mariposa/
├── brand/                     # Logotipos, ícone, banner e paleta Ateliê Mariposa (SVG)
├── scripts/
│   └── iniciar-windows.mjs    # Supervisor persistente em segundo plano (porta controle 47812)
├── iniciar-mariposa.vbs       # Launcher silencioso para Windows / Cloudflare Tunnel
├── docs/                      # Documentação viva e prints reais
├── packages/
│   ├── design-tokens/         # Tokens compartilhados e computeSpineMetrics()
│   └── shared/                # Tipos TS, parsers CSV/Kindle e helpers
└── apps/
    ├── api/                   # Fastify 5 + Prisma ORM + MySQL 8.0 + Uploads + Cache + SPA serving
    ├── web/                   # React 19 + Vite + PWA + 61 ícones autorais + L-bookends + scrollLock
    └── mobile/                # React Native / Expo (SDK 52) reaproveitando packages/*
```

---

## 2. Stack

| Camada | Escolha | Destaques |
| --- | --- | --- |
| **Frontend Web** | React 19 + TypeScript + Vite + PWA | Identidade **Ateliê Mariposa**, 61 ícones SVG autorais, `scrollLock.ts`, proteção anti-zoom iOS Safari e BottomNav em fluxo flex. |
| **App Nativo** | Expo (React Native, SDK 52) | Reaproveita `@mariposa/design-tokens`, `@mariposa/shared` e scanner nativo `expo-camera`. |
| **Backend & Produção** | Node.js + Fastify 5 + Zod + Prisma | Auth Bearer (`scrypt` + HMAC), isolamento multi-usuário e entrega unificada de `apps/web/dist`. |
| **Banco de Dados** | **MySQL 8.0** | Schema gerenciado via Prisma (`apps/api/prisma/schema.prisma`). |
| **Catálogo & Capas** | MySQL → Apple Books BR → Google Books → BrasilAPI → Open Library | Sanitização MARC/NFC, fallback `zoom=2 → zoom=1`, rejeição de URLs `/b/isbn/` especulativas, proxy CORS-safe com cache **L1 LRU RAM + L2 disco** (`ETag`/`304`, filtro `< 1KB`). |
| **Uploads Locais** | `apps/api/uploads/avatars` e `uploads/covers` | Servidos em `/api/avatars/:file` e `/api/covers/:file` com validação de MIME, tamanho e path traversal. |
| **Exportação de Cards** | HTML5 Canvas (Web) | PNGs em alta resolução (Story 9:16, Feed 4:5, X 16:9 e Retrospectiva) sem CORS. |

---

## 3. Modelo de Dados — MySQL 8.0

Schema completo em [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma).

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
    User ||--o{ UserFollow : "segue / seguidores"
    User ||--o{ FeedPoll : "cria enquetes"
    User ||--o{ FeedPollVote : "vota"
    User ||--o{ FocusRoomSession : "abajur coletivo"

    Book ||--o{ UserBook : "referenciado em"
    Book ||--o{ BuddyRead : "lido junto"
    Book ||--o{ FeedPollOption : "opção de enquete"

    UserBook ||--o{ ReadingSession : "sessões"
    UserBook ||--o{ ReadingNote : "citações e notas"
    UserBook ||--o{ ShelfItem : "aparece em"
    Shelf ||--o{ ShelfItem : "contém"

    FeedPoll ||--o{ FeedPollOption : "opções"
    FeedPoll ||--o{ FeedPollVote : "votos"
    FeedPollOption ||--o{ FeedPollVote : "recebe"

    BuddyRead ||--o{ BuddyReadMember : "membros"
```

### Principais decisões e campos adicionados
- **`User`:** inclui `avatarUrl`, `theme` (`dark` | `light`), `shelfTheme` (`walnut` | `oak` | `espresso`), `bookendTheme` (legado/fallback) e **`shelfBookends`** (`Json?` — mapa de aparadores individuais das prateleiras padrão: `reading`, `favorites`, `want_to_read`).
- **`Shelf`:** suporta `bookendTheme` (`String @default("none")`) e **`woodTheme`** (`walnut` | `oak` | `espresso` | `null`), permitindo personalizar cada prateleira independentemente.
- **`Book`:** separado de `UserBook`, com suporte a `workType` (`book` | `fanfic` | `webnovel` | `comic`), `seriesName`, `seriesOrder` e `sourceUrl`.
- **`UserBook`:** experiência pessoal (`status`, `format`, `currentPage`, `rating` `0.5–5.0`, `isFavorite`, `favoriteRank` Top 4, `reviewHasSpoiler`, **`reviewCriteria`** JSON com `plot`/`characters`/`writing`/`pace`, `moods`, override de lombada).
- **`UserFollow`:** grafo social entre leitores para o filtro *Seguindo*.
- **`FeedPoll`, `FeedPollOption`, `FeedPollVote`:** enquetes literárias com voto único por usuário/enquete.
- **`FocusRoomSession`:** sessões ativas do **Abajur Coletivo** com expiração automática (`expiresAt`).
- **`AuthAccount`, `FeedLike`, `FeedComment`, `BuddyRead`, `ImportJob`, `ExternalConnection`:** OAuth Google/Apple, interações sociais, leitura a dois, auditoria de importações e Hardcover Sync (AES-256-GCM).

---

## 4. Rotas de Destaque, Cache HTTP & Segurança

- **Auth Bearer obrigatória (`requestAuth.ts`):** todas as rotas privadas validam `Authorization: Bearer <token>` (HMAC SHA-256) e propriedade (`ownerUserId`).
- **Uploads seguros:**
  - `POST /api/users/:id/avatar` + `GET /api/avatars/:filename` (até 500KB, PNG/JPG/WebP, limpa avatar anterior).
  - `POST /api/books/cover-upload` + `GET /api/covers/:filename` (até 750KB, PNG/JPG/WebP).
- **Proxy de capas (`coverProxy.ts`):** aceita Google Books (com fallback `zoom=2 → zoom=1`), Open Library, BrasilAPI, Amazon e CDN Apple Books (`*.mzstatic.com`). URLs relativas (`/api/covers/...`) são servidas diretamente pelo frontend sem passar pelo proxy.
- **Cabeçalhos de cache (`server.ts`):**
  - `index.html` (`/` e SPA fallback): `Cache-Control: no-store, no-cache, must-revalidate, max-age=0`, `Pragma: no-cache`, `Expires: 0` (evita cache antigo no Safari iOS e Cloudflare Tunnel).
  - Demais arquivos estáticos fora de `assets/` (ex.: `manifest.webmanifest`): `Cache-Control: no-cache, must-revalidate`.
  - Bundles com hash em `assets/*`: `public, max-age=31536000, immutable`.
