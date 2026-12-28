<div align="center">

<a href="#-mariposa">
  <img src="brand/readme-banner.svg" alt="Mariposa — Só mais um capítulo" width="100%" />
</a>

<br />
<br />

<p>
  <img src="https://img.shields.io/badge/React-19-0F0D14?style=for-the-badge&logo=react&logoColor=F2A93B&labelColor=181521" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-0F0D14?style=for-the-badge&logo=typescript&logoColor=9B7EDE&labelColor=181521" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-6-0F0D14?style=for-the-badge&logo=vite&logoColor=FFCA6B&labelColor=181521" alt="Vite" />
  <img src="https://img.shields.io/badge/MySQL-8.0_+_Prisma-0F0D14?style=for-the-badge&logo=mysql&logoColor=6BBF8E&labelColor=181521" alt="MySQL 8.0 + Prisma" />
  <img src="https://img.shields.io/badge/Mobile--First-PWA_→_Expo-0F0D14?style=for-the-badge&labelColor=181521&color=E07157" alt="Mobile-First PWA para Expo" />
</p>

<p>
  <a href="#-telas-do-protótipo"><strong>Telas</strong></a> ·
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

O **Mariposa** nasce com o objetivo de criar uma alternativa brasileira moderna e social a plataformas como o Skoob e afins — feita sob medida para quem ama ler, acompanhar suas leituras, trocar impressões e descobrir boas histórias sem esbarrar nas limitações dos aplicativos atuais.

> **Por que "Mariposa"?**
>
> A escolha do nome buscou fugir do óbvio e construir uma marca própria, memorável e com alma brasileira:
>
> - **A metáfora:** assim como mariposas são atraídas pela luz à noite, leitores apaixonados viram a noite atraídos pela luz do abajur ou da tela — sempre rendidos ao clássico *"só mais um capítulo"*.
> - **Fora da casinha (não literal):** em vez de recorrer a palavras clichês como *livro*, *página*, *estante* ou *resenha*, o nome surpreende, gera curiosidade e provoca um sorriso quando a pessoa entende a referência.
> - **Personalidade:** jovem, descolado, social e 100% brasileiro, com foco em comunidade e descoberta.
> - **Identidade visual e marca:** tem forte potencial para um ícone marcante, uma paleta noturna com pontos de luz (tons escuros contrastando com brilho quente/âmbar e roxo suave) e uma linguagem própria para a comunidade.

---

## 📱 Telas do protótipo

Capturas reais do protótipo **React + Vite** em execução (modo mobile-first, temas **Meia-Noite** e **Papel**):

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
      <sub><b>Estante 3D · Perfil</b><br />Top 4 favoritos (estilo Letterboxd) e lombadas proporcionais.</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/assets/screenshots/card-studio.png" alt="Estúdio de Cards Compartilháveis" width="220" />
      <br />
      <sub><b>Estúdio de Cards</b><br />Exportação PNG em alta resolução para Stories, Feed e X.</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/assets/screenshots/brand-light.png" alt="Brandbook — Tema Papel" width="220" />
      <br />
      <sub><b>Marca · Tema Papel</b><br />Logotipos, paleta oficial copiável e sistema tipográfico.</sub>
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

> Todos os tokens de cor, espaçamento, tipografia e cálculo de lombadas vivem em [`packages/design-tokens`](packages/design-tokens/src/index.ts), prontos para **Web e React Native**.

---

## ✨ Funcionalidades

| Recurso | Como funciona |
| :--- | :--- |
| 🪵 **Estante Virtual com Lombadas 3D** | Livros em pé sobre madeira (Nogueira / Carvalho), largura proporcional ao número de páginas, altura variada, fita dourada para favoritos e alternância instantânea para grade de capas. |
| 📸 **Estúdio de Cards (Letterboxd-style)** | Gera **PNG real via HTML5 Canvas** (sem depender de servidor externo nem sofrer CORS) em **Story 9:16**, **Feed 4:5** e **X 16:9**, com 3 estilos visuais (*Meia-Noite*, *Papel* e *Cor do livro*). |
| 💞 **Leitura a Dois (Modo Casal)** | Barra comparativa de progresso para ler junto com o par ou amigos — notas marcadas com página ficam **seladas contra spoilers** até os dois chegarem lá. |
| 📖 **Diário de Leitura sem Atrito** | Check-in rápido (`+15` / `+30 pág.`), slider de progresso, avaliação com **meia-estrela (`0.5`–`5.0`)**, formatos (físico, e-book, audiobook), releituras e DNF sem culpa (*"Larguei"*). |
| 🔎 **Catálogo Brasileiro (ISBN)** | Estratégia de busca unificada usando **BrasilAPI ISBN** (prefixos `85`/`65`) + **Google Books API** + **Open Library**, com cache local no MySQL e cadastro manual. |
| 🔄 **Zero Lock-in** | Importação idempotente de outros apps e exportação completa em CSV/JSON em 1 clique. |

---

## 🔄 Importação & sincronização

| Plataforma | API oficial? | Estratégia no Mariposa |
| :--- | :---: | :--- |
| **Skoob** | Não | Script assistido local (o usuário roda logado, **sem entregar senha**) + upload CSV |
| **Goodreads** | Encerrada | Upload do CSV oficial (`Meus Livros → Importar e Exportar`) com limpeza automática de ISBN |
| **The StoryGraph** | Não pública | Upload do CSV oficial preservando frações de estrelas, humor, ritmo e tags |
| **Kindle** | Local | Importação do arquivo `My Clippings.txt` (citações e destaques) |
| **Hardcover** | **Sim (GraphQL)** | Sincronização bidirecional real via token pessoal (`api.hardcover.app/v1/graphql`) |

> O parser CSV funcional já está implementado em [`packages/shared/src/importers.ts`](packages/shared/src/importers.ts) e pode ser testado direto na aba **Importar** do protótipo. Veja os detalhes completos em [`docs/04-importacao-e-sincronizacao.md`](docs/04-importacao-e-sincronizacao.md).

---

## 🗺 Roadmap

| Fase | Status | Entregas principais |
| :--- | :---: | :--- |
| **Fase 0 — Fundação & Branding** | ✅ Concluída | Docs completas, logos SVG, design tokens, parser CSV e protótipo interativo mobile-first. |
| **Fase 1 — MVP Real (Web PWA + MySQL)** | ✅ Concluída | API Fastify + Prisma conectada ao `MySQL80`, busca real (BrasilAPI + Google Books + Open Library) e proxy de capas sem CORS. |
| **Fase 2 — Social, Casal & Sync** | ✅ Concluída | Login/cadastro real (`scrypt` + HMAC), prateleiras customizadas, Top 4 editável, Leitura a Dois, Scanner ISBN, Modo Abajur, Retrospectiva PNG, Kindle `My Clippings.txt` e Hardcover GraphQL Sync. |
| **Fase 3 — App Nativo (Expo)** | ✅ Concluída | App React Native em `apps/mobile` reaproveitando `@mariposa/design-tokens` e `@mariposa/shared`, com scanner nativo `expo-camera` e estante de lombadas. |

<details>
<summary><strong>📂 Ver estrutura do monorepo (Web → React Native)</strong></summary>

```text
mariposa/
├── brand/                         # Logos SVG, ícone, banner e paleta do README
├── docs/
│   ├── assets/screenshots/        # Prints reais do protótipo mobile-first
│   ├── 01-visao-produto.md
│   ├── 02-branding-e-design-system.md
│   ├── 03-funcionalidades-e-roadmap.md
│   ├── 04-importacao-e-sincronizacao.md
│   └── 05-arquitetura-e-banco-de-dados.md
├── packages/
│   ├── design-tokens/             # Cores (dark/light), tipografia e cálculo de lombadas
│   └── shared/                    # Tipos de domínio, parser CSV e catálogo mock
└── apps/
    ├── api/                       # Estrutura backend + schema Prisma para MySQL 8.0
    └── web/                       # Protótipo React 19 + Vite mobile-first (PWA)
```

</details>

---

## 📚 Documentação

| Documento | Conteúdo |
| :--- | :--- |
| [01 — Visão de Produto](docs/01-visao-produto.md) | Problema, proposta de valor, personas, referências e tom de voz |
| [02 — Branding e Design System](docs/02-branding-e-design-system.md) | Logotipo, paletas **Meia-Noite** & **Papel**, tipografia e componentes |
| [03 — Funcionalidades e Roadmap](docs/03-funcionalidades-e-roadmap.md) | Módulos do app, Modo Casal, estante 3D e plano em 4 fases |
| [04 — Importação e Sincronização](docs/04-importacao-e-sincronizacao.md) | Skoob, Goodreads, StoryGraph, Kindle, Bookmory e Hardcover |
| [05 — Arquitetura e Banco de Dados](docs/05-arquitetura-e-banco-de-dados.md) | Monorepo Web → Expo, diagrama ER e setup no **MySQL 8.0** |

---

## 🚀 Como rodar

Pré-requisitos: **Node.js 20+** e **npm**.

```bash
# 1. Instalar dependências (API + Web)
npm install

# 2. Aplicar schema e seed no MySQL 8.0 (após criar apps/api/.env)
npm run db:setup

# 3. Subir API + Web PWA juntos
npm run dev

# 4. Rodar o app nativo (Expo Go no celular)
npm --prefix apps/mobile install --legacy-peer-deps
npm run dev:mobile
```

> **Dica de visualização:** no desktop o app aparece em uma moldura de celular interativa (com botão para expandir ou alternar entre **Meia-Noite** e **Papel**). Você também pode usar `?tab=shelf`, `?tab=brand`, `?theme=light` ou `?studio=1` na URL.
>
> **Banco MySQL 8.0:** o schema está pronto em [`apps/api/prisma/schema.prisma`](apps/api/prisma/schema.prisma). Quando iniciar a Fase 1, copie `apps/api/.env.example` para `apps/api/.env` com suas credenciais locais.

---

<div align="center">
  <img src="brand/logo-mark.svg" alt="Ícone Mariposa" width="46" />
  <br />
  <sub>Feito sob a luz do abajur — <strong>só mais um capítulo</strong>.</sub>
</div>
