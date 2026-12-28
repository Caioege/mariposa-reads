# 02 — Branding e Design System

## 1. Conceito da Marca

O **Mariposa** nasce da imagem de quem é atraído pela **luz do abajur ou da tela** no silêncio da noite — sempre rendido ao *"só mais um capítulo"*.

- **Arquétipo:** O Companheiro Curioso / Noturno.
- **Sensação visual:** aconchego editorial, contraste quente sobre fundo escuro profundo, textura de papel e madeira em equilíbrio com interfaces modernas e limpas.
- **Evitar:** estética "livraria corporativa" fria, azul genérico de app SaaS, visual poluído cheio de banners e anúncios.

---

## 2. Logotipo (`brand/`)

O símbolo une três camadas de significado sem ficar literal demais:

1. **Silhueta de mariposa** simétrica e leve.
2. **Asas superiores em forma de livro aberto**, com nervuras suaves sugerindo páginas.
3. **Gota de luz âmbar** entre as antenas representando o foco do abajur — o ponto de atração.

| Arquivo | Uso recomendado |
| --- | --- |
| `brand/logo-mark.svg` | Símbolo isolado para avatares, selo de cards, loading e cabeçalhos compactos. |
| `brand/logo-full-dark.svg` | Marca completa (símbolo + wordmark `mariposa`) sobre fundos escuros. |
| `brand/logo-full-light.svg` | Marca completa sobre fundos claros/papel. |
| `brand/favicon.svg` | Ícone de aplicativo (iOS/Android/PWA) com fundo `#0F0D14`, halo âmbar e cantos arredondados (`rx=28`). |

**Regras básicas:**
- Manter área de respiro mínima equivalente a `0.5x` a altura do ponto de luz ao redor do símbolo.
- Nunca distorcer proporções nem aplicar sombra pesada colorida atrás da marca sobre fundos claros.
- Em tamanhos abaixo de `24px`, usar apenas o símbolo (`logo-mark.svg`).

---

## 3. Paletas de Cor & Tokens

O Mariposa usa **dois temas oficiais**. O tema **Meia-Noite** é o padrão por conforto visual na leitura noturna e destaque natural das capas e lombadas coloridas.

### Tema Escuro — `Meia-Noite` (padrão)

| Token | Hex / Valor | Papel | Contraste aproximado sobre `bg.surface` |
| --- | --- | --- | --- |
| `bg.canvas` | `#0F0D14` | Fundo principal (Noite de Veludo) | — |
| `bg.surface` | `#181521` | Cards, bottom sheets e barras | — |
| `bg.elevated` | `#221E2E` | Campos, chips, menus elevados | — |
| `bg.shelfTop` | `#3B2D24` | Topo iluminado da prateleira (Nogueira) | — |
| `bg.shelfEdge` | `#2A211C` | Frente da ripa de madeira | — |
| `text.primary` | `#F5EFE6` | Papel Creme — leitura principal | ~15.4:1 (AAA) |
| `text.secondary` | `#B5AEC2` | Metadados, subtítulos e autores | ~8.1:1 (AAA) |
| `text.muted` | `#7C758C` | Legendas e rótulos discretos | ~4.2:1 (AA large) |
| `accent.amber` | `#F2A93B` | **Primária** — Luz de Abajur, CTAs, estrelas | ~9.1:1 (AAA) |
| `accent.amberGlow` | `#FFCA6B` | Brilho, hover e destaque em cards | ~12.2:1 (AAA) |
| `accent.iris` | `#9B7EDE` | **Secundária** — Social, Modo Casal, citações | ~5.8:1 (AA+) |
| `accent.terracotta` | `#E07157` | Destaque quente, DNF, avisos suaves | ~5.9:1 (AA+) |
| `accent.sage` | `#6BBF8E` | Meta atingida, concluído, sucesso | ~8.3:1 (AAA) |
| `border.subtle` | `rgba(245, 239, 230, 0.08)` | Linhas divisórias sutis | — |

### Tema Claro — `Papel`

| Token | Hex / Valor | Papel |
| --- | --- | --- |
| `bg.canvas` | `#FAF6EE` | Papel Pólen — fundo diurno aconchegante |
| `bg.surface` | `#FFFFFF` | Cards limpos sobre papel |
| `bg.elevated` | `#F2EBDD` | Chips e campos suaves |
| `bg.shelfTop` | `#C8A986` | Prateleira Carvalho Claro |
| `bg.shelfEdge` | `#B18E67` | Frente da ripa de madeira |
| `text.primary` | `#1E1A26` | Nanquim — excelente legibilidade |
| `text.secondary` | `#5C556B` | Metadados e autores |
| `text.muted` | `#8C849B` | Rótulos discretos |
| `accent.amber` | `#C87A19` | Primária com bom contraste no claro |
| `accent.iris` | `#6D4FC2` | Secundária (Modo Casal / social) |
| `accent.terracotta` | `#C95239` | Avisos e destaques |
| `accent.sage` | `#3B8B5E` | Sucesso / metas concluídas |
| `border.subtle` | `rgba(30, 26, 38, 0.09)` | Linhas divisórias sutis |

> Os tokens oficiais em TypeScript vivem em `packages/design-tokens/src/index.ts`, compartilhados entre Web e React Native.

---

## 4. Tipografia

Três vozes tipográficas claras (Google Fonts na Web, carregáveis via `expo-font` no React Native):

| Família | Papel | Onde usar |
| --- | --- | --- |
| **Fraunces** (`Georgia, serif` fallback) | Editorial & Alma | Wordmark, títulos de tela, nomes de livro, lombadas, citações, cards compartilháveis. |
| **Plus Jakarta Sans** (`system-ui, sans-serif`) | Interface & Conforto | Botões, navegação, resenhas, filtros, inputs, rótulos e textos de apoio. |
| **JetBrains Mono** (`monospace`, `tabular-nums`) | Dados & Ritmo | Páginas (`184/432`), porcentagens, datas de leitura, ISBN e estatísticas. |

Escala base mobile:
- Display / Perfil: `28px` (Fraunces 600, tracking `-0.025em`)
- Título de tela / Card: `20px–22px` (Fraunces 600)
- Título de seção: `16px–17px` (Fraunces 600 ou Plus Jakarta 700)
- Corpo padrão: `14px–15px` (Plus Jakarta 400/500, line-height `1.5`)
- Micro / Nav / Badges: `11px–12px` (Plus Jakarta 600)
- Números de progresso: `tabular-nums` para evitar "pulos" ao incrementar páginas.

---

## 5. Diretrizes Mobile-First (cara de app real)

- **Zona do polegar:** ações primárias (check-in, abas, busca e criação de card) concentradas na metade inferior da tela.
- **Bottom Tab Bar:** 4 abas principais (**Início**, **Feed**, **Estante**, **Mais**) + botão central de destaque (**Explorar** com busca ao vivo e scanner ISBN).
- **Bottom Sheets em vez de modais desktop:** ficha completa do livro, editor de prateleiras e ajustes sobem da base com *drag handle* e fecham com toque fora.
- **Áreas de toque:** mínimo de `44×44px` em botões, ícones de tema e controles de paginação.
- **Safe areas:** respeito a `env(safe-area-inset-top)` e `env(safe-area-inset-bottom)` para uso em modo PWA instalado no iPhone/Android (`apple-mobile-web-app-capable`).

---

## 6. Componentes Assinatura

### A. Estante Virtual com Lombadas 3D & Capas Reais (`Bookshelf3D`)
- Cada livro é exibido em pé sobre uma ripa de madeira (*Nogueira*, *Carvalho* ou *Espresso*) com borda iluminada e sombra projetada.
- **Capas reais na lombada:** quando há `coverUrl` validada no catálogo, a lombada aplica a arte real com scrim para legibilidade e miniatura da capa na base.
- **Largura proporcional ao número de páginas** (aprox. `28px` para livros curtos até `54px` para calhamaços de 700+ páginas) e variação sutil de altura (`158px–188px`).
- **Andares customizáveis:** visualização empilhada combinando prateleiras padrão e prateleiras criadas livremente pelo usuário (públicas ou privadas, com ordenação de livros e andares).
- **Alternância instantânea** para grade de capas quando o usuário prefere ver a arte frontal.

### B. Estúdio de Cards Compartilháveis (`ShareCardStudio`)
- Inspirado no apelo imediato do Letterboxd, porém feito para livros.
- Formatos prontos em alta resolução via **HTML5 Canvas** (exportação PNG local sem CORS):
  - **Story (9:16 — 1080×1920)** para Instagram Stories / WhatsApp Status / TikTok.
  - **Feed (4:5 — 1080×1350)** para Instagram Feed.
  - **X / Twitter (16:9 — 1200×675)** para postagens rápidas e threads.
- Três temas de card: **Meia-Noite** (clássico Mariposa), **Papel Editorial** (minimalista creme) e **Cor do Livro** (usa a cor da lombada/capa).

---

## 7. Iconografia Autoral (`Mariposa Ink & Brass`)

- **Substituição completa de ícones genéricos:** o app não depende de `lucide-react`; todos os **61 ícones SVG** são próprios e vivem em [`apps/web/src/components/icons/`](../apps/web/src/components/icons/).
- **Linguagem duotone editorial:** traço `1.65` com cantos arredondados (`round`) combinado com uma camada tonal translúcida (`fillOpacity` de `0.15` no repouso e `0.28` no estado `active`), preservando preenchimento sólido em estados marcados (estrelas avaliadas e coração curtido).
- **Metáforas literárias:** nicho de leitura (`Home`), gota de abajur (`Flame`), estante com livro inclinado (`Library`), lupa de latão (`Search`), ampulheta (`Timer`), aspas serifadas (`Quote`), selo de cera (`AlertTriangle` para spoilers), olho com cílios (`Eye`), pena/tinteiro (`Pencil`), cartão story (`Share2`), e-reader (`Tablet`) e lua com estrela (`Moon`).
- **Vitrine de referência:** acessível via `?dev=brand` na aba de sistema de marca (`MARIPOSA_ICON_SHOWCASE`).
