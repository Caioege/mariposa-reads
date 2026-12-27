# Mariposa

Aplicativo brasileiro de leituras, resenhas e descoberta literária.

## Sobre o projeto

O **Mariposa** nasce com o objetivo de criar uma alternativa brasileira moderna e social a plataformas como o Skoob e afins — feita sob medida para quem ama ler, acompanhar suas leituras, trocar impressões e descobrir boas histórias sem esbarrar nas limitações dos aplicativos atuais.

## Por que "Mariposa"?

A escolha do nome buscou fugir do óbvio e construir uma marca própria, memorável e com alma brasileira:

- **A metáfora:** assim como mariposas são atraídas pela luz à noite, leitores apaixonados viram a noite atraídos pela luz do abajur ou da tela — sempre rendidos ao clássico *"só mais um capítulo"*.
- **Fora da casinha (não literal):** em vez de recorrer a palavras clichês como *livro*, *página*, *estante* ou *resenha*, o nome surpreende, gera curiosidade e provoca um sorriso quando a pessoa entende a referência.
- **Personalidade:** jovem, descolado, social e 100% brasileiro, com foco em comunidade e descoberta.
- **Identidade visual e marca:** tem forte potencial para um ícone marcante, uma paleta noturna com pontos de luz (por exemplo, tons escuros contrastando com brilho quente/âmbar ou roxo/dourado) e uma linguagem própria para a comunidade.

---

## Documentação do projeto

- [01 — Visão de Produto](docs/01-visao-produto.md) — proposta de valor, personas, referências (Skoob, Letterboxd, Hardcover, StoryGraph, Literal, Fable, Bookmory) e voz da marca.
- [02 — Branding e Design System](docs/02-branding-e-design-system.md) — conceito do logotipo, paletas **Meia-Noite** (escura) e **Papel** (clara), tipografia, padrões mobile-first e componentes assinatura.
- [03 — Funcionalidades e Roadmap](docs/03-funcionalidades-e-roadmap.md) — diário de leitura, Modo Casal / Leitura a Dois sem spoilers, estante virtual com lombadas 3D, estúdio de cards e roadmap em 4 fases.
- [04 — Importação e Sincronização](docs/04-importacao-e-sincronizacao.md) — Skoob (script assistido + CSV), Goodreads, StoryGraph, Kindle Clippings, Bookmory e sync real via GraphQL do Hardcover.
- [05 — Arquitetura e Banco de Dados](docs/05-arquitetura-e-banco-de-dados.md) — monorepo preparado para **React Web (PWA) → React Native (Expo)**, API REST e schema **MySQL 8.0** via Prisma.

## Ativos de marca (`brand/`)

- `brand/logo-mark.svg` — símbolo isolado (mariposa com asas de livro aberto e ponto de luz âmbar)
- `brand/logo-full-dark.svg` — logotipo horizontal para fundos escuros
- `brand/logo-full-light.svg` — logotipo horizontal para fundos claros
- `brand/favicon.svg` — ícone quadrado arredondado para app/PWA/favicon

## Estrutura do repositório

```text
mariposa/
├── brand/                     # Logotipos e ícone em SVG
├── docs/                      # Documentação de produto, design, importação e arquitetura
├── packages/
│   ├── design-tokens/         # Cores, tipografia, espaçamentos e métricas de lombada (Web + RN)
│   └── shared/                # Tipos de domínio, parser CSV e dados de exemplo (Web + RN)
└── apps/
    ├── api/                   # Estrutura da API + schema Prisma para MySQL 8.0
    └── web/                   # Protótipo interativo React + Vite mobile-first (PWA)
```

## Como rodar o protótipo visual

Pré-requisitos: **Node.js 20+** e **npm**.

```bash
npm install
npm run dev
```

Para validar TypeScript e gerar o build de produção:

```bash
npm run build
```

> O banco de dados **MySQL 8.0** já está modelado em `apps/api/prisma/schema.prisma`. Copie `apps/api/.env.example` para `apps/api/.env` com suas credenciais locais quando for iniciar a Fase 1 do backend.
