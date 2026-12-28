<div align="center">

<a href="#-mariposa">
  <img src="brand/readme-banner.svg" alt="Mariposa — Só mais um capítulo" width="100%" />
</a>

<br />
<br />

<p>
  <img src="https://img.shields.io/badge/Versão-v1.0.0--beta-0F0D14?style=for-the-badge&labelColor=181521&color=F2A93B" alt="v1.0.0-beta Teste Fechado" />
  <img src="https://img.shields.io/badge/React-19-0F0D14?style=for-the-badge&logo=react&logoColor=F2A93B&labelColor=181521" alt="React 19" />
  <img src="https://img.shields.io/badge/Fastify-5-0F0D14?style=for-the-badge&logo=fastify&logoColor=FFCA6B&labelColor=181521" alt="Fastify 5" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-0F0D14?style=for-the-badge&logo=typescript&logoColor=9B7EDE&labelColor=181521" alt="TypeScript" />
  <img src="https://img.shields.io/badge/MySQL-8.0_+_Prisma-0F0D14?style=for-the-badge&logo=mysql&logoColor=6BBF8E&labelColor=181521" alt="MySQL 8.0 + Prisma" />
  <img src="https://img.shields.io/badge/PWA_+_Expo-Mobile--First-0F0D14?style=for-the-badge&labelColor=181521&color=E07157" alt="PWA e Expo" />
</p>

<p>
  <a href="#-telas-do-aplicativo"><strong>Telas</strong></a> ·
  <a href="#-identidade-visual"><strong>Branding</strong></a> ·
  <a href="#-funcionalidades"><strong>Funcionalidades</strong></a> ·
  <a href="#-importação--sincronização"><strong>Importação</strong></a> ·
  <a href="#-roadmap"><strong>Roadmap</strong></a> ·
  <a href="#-documentação"><strong>Docs</strong></a> ·
  <a href="#-como-rodar"><strong>Como rodar</strong></a>
</p>

</div>

---

## Sobre o projeto

O **Mariposa** é uma alternativa brasileira moderna, rápida e social a plataformas como o Skoob e o Goodreads — feita sob medida para quem ama ler, acompanhar suas leituras, organizar uma estante virtual com lombadas reais, trocar impressões sem spoilers e descobrir boas histórias sem esbarrar em lentidão ou poluição visual.

> **Por que "Mariposa"?**
>
> - **A metáfora:** assim como mariposas são atraídas pela luz à noite, leitores apaixonados viram a noite atraídos pela luz do abajur ou da tela — sempre rendidos ao clássico *"só mais um capítulo"*.
> - **Personalidade própria:** foge dos clichês literários (*livro*, *página*, *estante*, *resenha*) para construir uma marca brasileira jovem, memorável e acolhedora.
> - **Pronto para Teste Fechado (`v1.0.0-beta`):** autenticação real com isolamento por usuário, servidor único de produção (API + PWA) e guia rápido de publicação em [`docs/06-deploy-beta-fechado.md`](docs/06-deploy-beta-fechado.md).

---

## 📱 Telas do aplicativo

Capturas reais do **Mariposa** em execução mobile-first (temas **Meia-Noite** e **Papel**):

<div align="center">

<table>
  <tr>
    <td align="center" width="25%">
      <img src="docs/assets/screenshots/home-dark.png" alt="Tela Início — Tema Meia-Noite" width="220" />
      <br />
      <sub><b>Início · Meia-Noite</b><br />Check-in em 1 toque, Leitura a Dois sem spoilers e meta anual.</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/assets/screenshots/shelf-spines.png" alt="Perfil Instagramável e Estante 3D" width="220" />
      <br />
      <sub><b>Estante 3D · Perfil</b><br />Top 4 favoritos (estilo Letterboxd) e lombadas com capas reais.</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/assets/screenshots/card-studio.png" alt="Estúdio de Cards Compartilháveis" width="220" />
      <br />
      <sub><b>Estúdio de Cards</b><br />Exportação PNG em alta resolução para Stories, Feed e X.</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/assets/screenshots/brand-light.png" alt="Sistema de Marca — Tema Papel" width="220" />
      <br />
      <sub><b>Marca · Tema Papel</b><br />Logotipos, paleta oficial, tipografia e ícones autorais.</sub>
    </td>
  </tr>
</table>

</div>

---

## 🎨 Identidade visual

O logotipo une a silhueta da **mariposa**, **asas superiores em forma de livro aberto** e uma **gota de luz âmbar** acima do corpo representando o foco do abajur. Ele se adapta automaticamente ao tema claro ou escuro do GitHub:

<div align="center">
  <br />
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/logo-full-dark.svg" />
    <img src="brand/logo-full-light.svg" alt="Logotipo Mariposa" width="380" />
  </picture>
  <br />
  <br />
  <img src="brand/palette-strip.svg" alt="Paleta oficial Mariposa" width="100%" />
</div>

<br />

| Voz tipográfica | Família | Onde brilha |
| :--- | :--- | :--- |
| **Editorial & Alma** | `Fraunces` | Wordmark, títulos, lombadas, citações e cards compartilháveis |
| **Interface & Conforto** | `Plus Jakarta Sans` | Botões, navegação, filtros, resenhas e leitura diária |
| **Dados & Ritmo** | `JetBrains Mono` | Páginas (`168 / 264`), porcentagens, ISBN e estatísticas |

**Iconografia autoral (`Mariposa Ink & Brass`)** — 100% livre de pacotes genéricos: **61 ícones SVG próprios** em [`apps/web/src/components/icons/`](apps/web/src/components/icons/) desenhados em **duotone editorial** (traço `1.65` arredondado + camada tonal suave adaptável ao estado ativo) com metáforas literárias como nicho de leitura, gota de abajur, estante com livro inclinado, ampulheta, aspas serifadas, selo de cera para spoilers e pena/tinteiro.

> Todos os tokens de cor, espaçamento, tipografia e cálculo de lombadas vivem em [`packages/design-tokens`](packages/design-tokens/src/index.ts), compartilhados entre **Web e React Native**.

---

## ✨ Funcionalidades

| Recurso | Como funciona |
| :--- | :--- |
| 🪵 **Estante Virtual com Capas Reais & Andares** | Lombadas 3D com **arte real da capa**, largura proporcional ao número de páginas, prateleiras padrão e **prateleiras personalizadas livres** (públicas ou privadas, com reordenação de livros e andares) em 3 madeiras (*Nogueira*, *Carvalho*, *Espresso*). |
| 🔎 **Explorar & Página Completa do Livro** | Busca ao vivo, **scanner ISBN pela câmera** e vitrine de livros em alta. Tocar em qualquer livro abre sua ficha completa com sinopse expansível, média e histograma da comunidade, resenhas, sessões e citações. |
| 🔥 **Feed da Comunidade & Escudo de Spoilers** | Feed cronológico (sem algoritmo barulhento) com filtros (*Tudo*, *Resenhas*, *Citações*, *Progresso* e *Meu histórico*), curtidas, comentários e **blur automático com botão "Revelar"** em qualquer texto marcado como spoiler. |
| 📸 **Estúdio de Cards & Retrospectiva PNG** | Gera **PNG em alta resolução via HTML5 Canvas** em **Story 9:16**, **Feed 4:5** e **X 16:9** (3 temas) além da retrospectiva anual com gráfico de 12 meses e mosaico de capas. |
| 🕯️ **Modo Abajur & Leitura a Dois** | Cronômetro de sessão de leitura que atualiza progresso automaticamente + **Leitura a Dois** com escolha real de parceiro da comunidade e notas seladas contra spoilers até a página combinada. |
| 🔐 **Contas Reais, Privacidade & OAuth** | Tela de boas-vindas com cadastro/login (`scrypt` + HMAC Bearer), **isolamento completo por usuário** em todas as rotas privadas, **Google OAuth** e **Sign in with Apple** (exibido automaticamente apenas no iOS). |
| ⚡ **Cache de Capas em 2 Níveis & Catálogo Local** | Proxy de capas sem CORS com **L1 LRU em RAM + L2 em disco** (`ETag`/`304`, filtro contra imagens inválidas `1×1`) e persistência automática no MySQL das consultas à BrasilAPI, Google Books e Open Library. |
| 🔄 **Importação & Zero Lock-in** | Importação idempotente de CSVs/destaques, sincronização com Hardcover e exportação completa autenticada em **CSV (Goodreads)** e **JSON**. |

---

## 🔄 Importação & sincronização

| Plataforma | API oficial? | Estratégia no Mariposa |
| :--- | :---: | :--- |
| **Skoob** | Não | Script assistido local (o usuário roda logado, **sem entregar senha**) + upload CSV |
| **Goodreads** | Encerrada | Upload do CSV oficial (`Meus Livros → Importar e Exportar`) com limpeza automática de ISBN |
| **The StoryGraph** | Não pública | Upload do CSV oficial preservando frações de estrelas, humor, ritmo e tags |
| **Kindle** | Local | Importação do arquivo `My Clippings.txt` (citações e destaques direto para os livros) |
| **Hardcover** | **Sim (GraphQL)** | Sincronização real via token pessoal salvo com **AES-256-GCM** (`api.hardcover.app/v1/graphql`) |

> O parser CSV e o parser do Kindle vivem em [`packages/shared/src/importers.ts`](packages/shared/src/importers.ts). Veja os detalhes completos em [`docs/04-importacao-e-sincronizacao.md`](docs/04-importacao-e-sincronizacao.md).

---

## 🗺 Roadmap

| Fase | Status | Entregas principais |
| :--- | :---: | :--- |
| **Fase 0 — Fundação & Branding** | ✅ Concluída | Docs completas, logos SVG, design tokens, parsers CSV e identidade visual. |
| **Fase 1 — MVP Real (Web PWA + MySQL)** | ✅ Concluída | API Fastify + Prisma no `MySQL80`, busca em cascata (BrasilAPI + Google Books + Open Library), cache em 2 níveis e persistência do catálogo. |
| **Fase 2 — Social, Casal & Sync** | ✅ Concluída | Auth (`scrypt` + HMAC), OAuth Google/Apple (iOS), prateleiras customizáveis em Andares, Top 4, Scanner ISBN, Modo Abajur, Retrospectiva PNG, Kindle e Hardcover Sync. |
| **Fase 3 — App Nativo (Expo)** | ✅ Concluída | App React Native em `apps/mobile` reaproveitando `@mariposa/design-tokens` e `@mariposa/shared`, com scanner `expo-camera` e estante de lombadas. |
| **v1.0.0-beta — Teste Fechado** | ✅ Concluída | Tela de boas-vindas/cadastro, isolamento multi-usuário na API, **61 ícones autorais Mariposa Ink**, lombadas com capas reais, página completa do livro, Feed + Spoilers, PWA instalável e **servidor único de produção**. |

<details>
<summary><strong>📂 Ver estrutura do monorepo (Web PWA + API + Expo)</strong></summary>

```text
mariposa/
├── brand/                         # Logos SVG, ícone, banner e paleta do README
├── docs/
│   ├── assets/screenshots/        # Prints reais do app mobile-first
│   ├── 01-visao-produto.md
│   ├── 02-branding-e-design-system.md
│   ├── 03-funcionalidades-e-roadmap.md
│   ├── 04-importacao-e-sincronizacao.md
│   ├── 05-arquitetura-e-banco-de-dados.md
│   └── 06-deploy-beta-fechado.md  # Guia rápido para publicar e convidar testadores
├── packages/
│   ├── design-tokens/             # Cores (dark/light), tipografia e cálculo de lombadas
│   └── shared/                    # Tipos de domínio, parsers CSV/Kindle e helpers
└── apps/
    ├── api/                       # Fastify 5 + Prisma + MySQL 8.0 + Auth + Cache + SPA serving
    ├── web/                       # React 19 + Vite + PWA + 61 ícones autorais em components/icons/
    └── mobile/                    # React Native / Expo (SDK 52) reaproveitando packages/*
```

</details>

---

## 📚 Documentação

| Documento | Conteúdo |
| :--- | :--- |
| [01 — Visão de Produto](docs/01-visao-produto.md) | Problema, proposta de valor, personas, referências e tom de voz |
| [02 — Branding e Design System](docs/02-branding-e-design-system.md) | Logotipo, paletas **Meia-Noite** & **Papel**, tipografia e **Iconografia Mariposa Ink** |
| [03 — Funcionalidades e Roadmap](docs/03-funcionalidades-e-roadmap.md) | Módulos entregues, Feed com spoilers, Modo Casal e evolução |
| [04 — Importação e Sincronização](docs/04-importacao-e-sincronizacao.md) | Skoob, Goodreads, StoryGraph, Kindle, Bookmory e Hardcover |
| [05 — Arquitetura e Banco de Dados](docs/05-arquitetura-e-banco-de-dados.md) | Monorepo Web → Expo, diagrama ER, auth multi-usuário e cache de capas |
| [06 — Deploy e Teste Fechado](docs/06-deploy-beta-fechado.md) | Como publicar hoje (Cloudflare Tunnel ou nuvem) e instalar no celular |

---

## 🚀 Como rodar

Pré-requisitos: **Node.js 20+**, **npm** e **MySQL 8.0**.

### Desenvolvimento local

```bash
# 1. Instalar dependências (API + Web)
npm install

# 2. Configure apps/api/.env a partir de apps/api/.env.example
#    e aplique o schema no MySQL 8.0
npm run db:setup

# 3. Subir API (porta 3333) e Web PWA (porta 5175)
npm run dev:api
npm run dev:web
```

### Produção / Teste Fechado (servidor único)

```bash
# Gera o build da API + Web PWA e serve tudo em http://localhost:3333/
npm run build
npm start
```

### App nativo (Expo Go no celular)

```bash
npm --prefix apps/mobile install --legacy-peer-deps
npm run dev:mobile
```

> **Publicação para amigos/testadores:** consulte [`docs/06-deploy-beta-fechado.md`](docs/06-deploy-beta-fechado.md) para gerar um link HTTPS em minutos ou subir na nuvem (Railway / Render).
>
> **Referência visual interna:** adicione `?dev=brand` à URL para visualizar o guia de marca, paleta e vitrine de ícones autorais fora da navegação dos usuários.

---

<div align="center">
  <img src="brand/logo-mark.svg" alt="Ícone Mariposa" width="46" />
  <br />
  <sub>Feito sob a luz do abajur — <strong>só mais um capítulo</strong>.</sub>
</div>
