<div align="center">

<a href="#-mariposa">
  <img src="brand/readme-banner.svg" alt="Mariposa — Só mais um capítulo" width="100%" />
</a>

<br />
<br />

<p>
  <img src="https://img.shields.io/badge/Versão-v1.0.0--beta.1-12100E?style=for-the-badge&labelColor=1A1613&color=DF9E42" alt="v1.0.0-beta.1 Teste Fechado" />
  <img src="https://img.shields.io/badge/React-19-12100E?style=for-the-badge&logo=react&logoColor=DF9E42&labelColor=1A1613" alt="React 19" />
  <img src="https://img.shields.io/badge/Fastify-5-12100E?style=for-the-badge&logo=fastify&logoColor=F2BE6C&labelColor=1A1613" alt="Fastify 5" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-12100E?style=for-the-badge&logo=typescript&logoColor=9C7DB8&labelColor=1A1613" alt="TypeScript" />
  <img src="https://img.shields.io/badge/MySQL-8.0_+_Prisma-12100E?style=for-the-badge&logo=mysql&logoColor=6FA686&labelColor=1A1613" alt="MySQL 8.0 + Prisma" />
  <img src="https://img.shields.io/badge/PWA_+_Expo-Mobile--First-12100E?style=for-the-badge&labelColor=1A1613&color=D1654A" alt="PWA e Expo" />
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

O **Mariposa** é uma alternativa brasileira moderna, rápida e social ao Skoob e ao Goodreads — feita para quem ama ler, acompanhar suas leituras sem atrito, montar uma estante virtual com **lombadas reais e aparadores em L por prateleira**, trocar impressões sem spoilers e gerar cards prontos para compartilhar.

> **Por que "Mariposa"?**
>
> - **A metáfora:** assim como mariposas são atraídas pela luz à noite, leitores apaixonados viram a noite atraídos pela luz do abajur ou da tela — sempre rendidos ao clássico *"só mais um capítulo"*.
> - **Identidade *Ateliê Mariposa*:** visual editorial de livraria independente brasileira em dois temas persistentes (**Noite sob o Abajur** e **Papel Pólen**), com textura analógica de papel, tipografia `Fraunces` e perfil estilo *Ex Libris*.
> - **Pronto para Teste Fechado (`v1.0.0-beta.1`):** autenticação real com isolamento por usuário, servidor único de produção (API + PWA), proteção anti-zoom no Safari iOS e inicialização silenciosa persistente no Windows em [`docs/06-deploy-beta-fechado.md`](docs/06-deploy-beta-fechado.md).

---

## 📱 Telas do aplicativo

Capturas reais do **Mariposa** em execução mobile-first (`390×844` @ 2x) nos temas **Noite sob o Abajur** e **Papel Pólen**:

<div align="center">

<table>
  <tr>
    <td align="center" width="25%">
      <img src="docs/assets/screenshots/home-dark.png" alt="Tela Início — Noite sob o Abajur" width="220" />
      <br />
      <sub><b>Início · Noite sob o Abajur</b><br />Frontispício editorial, fitas de marcador e BottomNav acoplada.</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/assets/screenshots/shelf-exlibris.png" alt="Perfil Ex Libris e Top 4" width="220" />
      <br />
      <sub><b>Perfil · Ex Libris</b><br />Borda dupla interna, bio em itálico e Top 4 em algarismos romanos.</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/assets/screenshots/shelf-spines.png" alt="Estante 3D com aparadores em L por prateleira" width="220" />
      <br />
      <sub><b>Estante · Aparadores em L</b><br />Cada prateleira com seu próprio aparador de saga e madeira.</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/assets/screenshots/shelf-light.png" alt="Tema Papel Pólen" width="220" />
      <br />
      <sub><b>Estante · Papel Pólen</b><br />Papel creme brasileiro, tinta sépia e latão envelhecido.</sub>
    </td>
  </tr>
</table>

</div>

---

## 🎨 Identidade visual (*Ateliê Mariposa*)

O logotipo une a silhueta da **mariposa**, **asas superiores em forma de livro aberto** e uma **gota de luz âmbar** acima do corpo representando o foco do abajur. Toda a paleta parte das cores da própria marca — sem brilhos roxos genéricos:

<div align="center">
  <br />
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/logo-full-dark.svg" />
    <img src="brand/logo-full-light.svg" alt="Logotipo Mariposa" width="380" />
  </picture>
  <br />
  <br />
  <img src="brand/palette-strip.svg" alt="Paleta oficial Ateliê Mariposa" width="100%" />
</div>

<br />

| Voz tipográfica | Família | Onde brilha |
| :--- | :--- | :--- |
| **Editorial & Alma** | `Fraunces` | Wordmark, frontispício em itálico, lombadas, citações e cards |
| **Interface & Conforto** | `Plus Jakarta Sans` | Botões editoriais (`8–10px`), navegação acoplada, filtros e resenhas |
| **Dados & Ritmo** | `JetBrains Mono` | Páginas (`308 / 733`), `EX LIBRIS`, porcentagens, ISBN e estatísticas |

**Iconografia autoral (`Mariposa Ink & Brass`)** — **61 ícones SVG próprios** em [`apps/web/src/components/icons/`](apps/web/src/components/icons/) desenhados em **duotone editorial** (sem `lucide-react`), com textura sutil de papel (`feTurbulence`) sobre a interface.

---

## ✨ Funcionalidades

| Recurso | Como funciona |
| :--- | :--- |
| 🪵 **Estante em Nichos & Aparadores em L por Prateleira** | Lombadas 3D com **capas reais** em nichos sombreados. **Cada prateleira personalizada** (e cada prateleira padrão!) tem seu próprio **aparador arquitetônico em L** (10 temas de sagas: *Terra-Média*, *Arrakis*, *Abajur*, *Mundo Bruxo*, *Scadrial*, *Basgiath*, *Westeros*, *Prythian*, *Olimpo* e *Gatinho*) e acabamento de madeira (*Nogueira*, *Carvalho*, *Espresso*), com **prévia ao vivo** no editor e upload de **foto de perfil**. |
| 🔎 **Explorar, Apple Books BR & Séries** | Busca em cascata combinando **cache MySQL**, **Apple Books BR** (capas `600×900` e sinopses em PT-BR), **Google Books**, **BrasilAPI ISBN** e **Open Library** (apenas `cover_i` real, com higienização de caracteres MARC). Inclui scanner ISBN pela câmera, **faixa de volumes da mesma série/saga** e **visualização da capa em tela cheia** via portal. |
| ✍️ **Obras Manuais, Fanfics & Webnovels** | Cadastro completo para livros sem ISBN, fanfics, webnovels, HQs e mangás com **upload próprio de capa** (`/api/covers/:file`), cor de lombada, fandom/tags, link externo e vínculo de série/volume. |
| 🔥 **Feed Social, Enquetes & Escudo de Spoilers** | Feed cronológico com filtros (*Tudo*, *Seguindo*, *Na minha fila*, *Resenhas*, *Citações*, *Progresso*, *Meu histórico*), **seguir leitores**, **enquetes literárias** rápidas, curtidas, comentários e **blur automático com botão "Revelar"**. |
| ⭐ **Avaliação Detalhada & Mapa de Autores** | Avaliação com meia-estrela (`0.5–5.0`) + painel opcional de critérios (**Enredo**, **Personagens**, **Escrita**, **Ritmo** e *moods*). Na Estante, visões dedicadas de **Autores** (contagem e média) e **Por mês**. |
| 🕯️ **Abajur Coletivo & Leitura a Dois** | Cronômetro noturno integrado às **salas de foco ao vivo** (*Corujão Literário*, *Sprint 25 min*, *Clube de Fantasia*) + **Leitura a Dois** com notas seladas contra spoilers até a página combinada. |
| 📸 **Estúdio de Cards Personalizável & Retrospectiva** | Gera **PNG em alta resolução via HTML5 Canvas** (**Story 9:16**, **Feed 4:5**, **X 16:9**) com 6 presets, **3 seletores manuais de cor**, fundo com blur da capa, selo superior, progresso, moods e citação editável, além da Retrospectiva anual. |
| 📱 **Polimento Mobile / iOS Safari PWA** | **Bloqueio de rolagem do fundo** atrás de qualquer sheet/modal com preservação exata de `scrollTop` (`scrollLock.ts`), gestos de arraste/expansão, proteção contra **auto-zoom no Safari iOS** (`font-size: 16px` em inputs, `maximum-scale=1.0`, `touch-action: manipulation`), **BottomNav flex** acoplada que se recolhe com o teclado virtual e cache `no-store` no HTML. |
| 🔐 **Contas Reais, Tema Persistente & Zero Lock-in** | Cadastro/login (`scrypt` + HMAC Bearer), isolamento multi-usuário, **Google OAuth**, **Sign in with Apple** (iOS), tema sincronizado no **MySQL + `localStorage`** (sem flash ao abrir) e exportação CSV/JSON. |

---

## 🔄 Importação & sincronização

| Plataforma | API oficial? | Estratégia no Mariposa |
| :--- | :---: | :--- |
| **Skoob** | Não | **Assistente Guiado em 3 etapas** (`SkoobMigrationWizard`: script local seguro sem senha → prévia → importação) |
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
| **v1.0.0-beta.1 — Ateliê & Comunidade** | ✅ Concluída | Identidade editorial **Ateliê Mariposa** (*Noite sob o Abajur* & *Papel Pólen*), **61 ícones autorais**, **aparadores em L por prateleira** com madeiras individuais, **Apple Books BR**, 8 recursos de comunidade (Assistente Skoob, Fanfics/Obras Manuais, Enquetes, Séries, Mapa de Autores, Seguir Leitores, Abajur Coletivo, Critérios de Avaliação), lightbox de capa, scroll lock, blindagem anti-zoom iOS Safari e servidor persistente no Windows. |

<details>
<summary><strong>📂 Ver estrutura do monorepo (Web PWA + API + Expo)</strong></summary>

```text
mariposa/
├── brand/                         # Logos SVG, ícone, banner e paleta Ateliê Mariposa
├── scripts/                       # Inicialização persistente no Windows (iniciar-windows.mjs)
├── iniciar-mariposa.vbs           # Launcher silencioso para Cloudflare Tunnel / auto-start
├── docs/
│   ├── assets/screenshots/        # Prints reais mobile-first (Noite sob o Abajur & Papel Pólen)
│   ├── 01-visao-produto.md
│   ├── 02-branding-e-design-system.md
│   ├── 03-funcionalidades-e-roadmap.md
│   ├── 04-importacao-e-sincronizacao.md
│   ├── 05-arquitetura-e-banco-de-dados.md
│   └── 06-deploy-beta-fechado.md
├── packages/
│   ├── design-tokens/             # Cores (dark/light), tipografia e cálculo de lombadas
│   └── shared/                    # Tipos de domínio, parsers CSV/Kindle e helpers
└── apps/
    ├── api/                       # Fastify 5 + Prisma + MySQL 8.0 + Apple/Brasil/Google/OL + Cache + SPA
    ├── web/                       # React 19 + Vite + PWA + 61 ícones autorais + scrollLock + L-bookends
    └── mobile/                    # React Native / Expo (SDK 52) reaproveitando packages/*
```

</details>

---

## 📚 Documentação

| Documento | Conteúdo |
| :--- | :--- |
| [01 — Visão de Produto](docs/01-visao-produto.md) | Problema, proposta de valor, personas, referências e tom de voz |
| [02 — Branding e Design System](docs/02-branding-e-design-system.md) | Identidade **Ateliê Mariposa**, **Ex Libris**, **aparadores em L**, **Mariposa Ink** e diretrizes iOS |
| [03 — Funcionalidades e Roadmap](docs/03-funcionalidades-e-roadmap.md) | Módulos entregues, 8 recursos da comunidade, Apple Books BR e evolução |
| [04 — Importação e Sincronização](docs/04-importacao-e-sincronizacao.md) | Assistente Skoob em 3 etapas, Goodreads, StoryGraph, Kindle e Hardcover |
| [05 — Arquitetura e Banco de Dados](docs/05-arquitetura-e-banco-de-dados.md) | Monorepo Web → Expo, diagrama ER atualizado, uploads, cache, scroll lock e headers HTTP |
| [06 — Deploy e Teste Fechado](docs/06-deploy-beta-fechado.md) | Servidor único, launcher persistente no Windows, Cloudflare Tunnel e PWA no iOS |

---

## 🚀 Como rodar

Pré-requisitos: **Node.js 20+**, **npm** e **MySQL 8.0**.

### Desenvolvimento local

```bash
npm install
npm run db:setup
npm run dev:api
npm run dev:web
```

### Produção / Teste Fechado (servidor único)

```bash
npm run build
npm start
```

No Windows, também é possível iniciar em segundo plano com auto-restart (controlado em `127.0.0.1:47812`, logs em `logs/inicializacao.log`) executando `iniciar-mariposa.vbs`.

### App nativo (Expo Go no celular)

```bash
npm --prefix apps/mobile install --legacy-peer-deps
npm run dev:mobile
```

> **Publicação para testadores:** consulte [`docs/06-deploy-beta-fechado.md`](docs/06-deploy-beta-fechado.md).
>
> **Referência visual interna:** adicione `?dev=brand` à URL para visualizar o guia de marca, paleta e vitrine de ícones autorais fora da navegação dos usuários.

---

<div align="center">
  <img src="brand/logo-mark.svg" alt="Ícone Mariposa" width="46" />
  <br />
  <sub>Feito sob a luz do abajur — <strong>só mais um capítulo</strong>.</sub>
</div>
