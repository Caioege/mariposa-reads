# 02 — Branding e Design System (*Ateliê Mariposa*)

## 1. Conceito da Marca

O **Mariposa** nasce da imagem de quem é atraído pela **luz do abajur ou da tela** no silêncio da noite — sempre rendido ao *"só mais um capítulo"*.

- **Direção visual (`Ateliê Mariposa`):** estética editorial de **livraria independente brasileira**, partindo diretamente das cores do logotipo (latão escovado, terracota e ameixa crepuscular).
- **Textura tátil:** grão analógico sutil de papel (`SVG feTurbulence`, `opacity: 0.03` no escuro / `0.025` no claro) sobre toda a interface.
- **Evitar:** fundos roxo-índigo genéricos, gradientes neon, pílulas SaaS exageradas, anúncios e visual de planilha.

---

## 2. Logotipo (`brand/`)

O símbolo une três camadas de significado:

1. **Silhueta de mariposa** simétrica e leve.
2. **Asas superiores em forma de livro aberto**, com nervuras suaves sugerindo páginas.
3. **Gota de luz âmbar** entre as antenas representando o foco do abajur.

| Arquivo | Uso recomendado |
| --- | --- |
| `brand/logo-mark.svg` | Símbolo isolado para avatares, selo de cards, loading e cabeçalhos compactos. |
| `brand/logo-full-dark.svg` | Marca completa (símbolo + wordmark `mariposa`) sobre fundos escuros. |
| `brand/logo-full-light.svg` | Marca completa sobre fundos claros/papel. |
| `brand/palette-strip.svg` | Faixa oficial da paleta **Ateliê Mariposa** exibida no README. |
| `brand/favicon.svg` | Ícone de aplicativo (iOS/Android/PWA). |

---

## 3. Paletas de Cor & Tokens

O Mariposa possui **dois temas oficiais persistidos** no **MySQL (`User.theme`)** e no **`localStorage`** (com script anti-flash em `apps/web/index.html`).

### Tema Escuro — `Noite sob o Abajur` (padrão)

| Token | Hex / Valor | Papel |
| --- | --- | --- |
| `bg.canvas` | `#12100E` | Carvão Espresso — fundo noturno quente |
| `bg.surface` | `#1A1613` | Capa Nogueira — cards, bottom sheets e barras |
| `bg.elevated` | `#241F1B` | Campos, chips e superfícies elevadas |
| `text.primary` | `#F4EDE2` | Papel Creme — leitura principal |
| `text.secondary` | `#B7ACA0` | Metadados, subtítulos e autores |
| `text.muted` | `#847A6F` | Legendas e rótulos discretos |
| `accent.amber` | `#DF9E42` | **Primária** — Latão do Abajur, CTAs, estrelas |
| `accent.amberGlow` | `#F2BE6C` | Destaque em itálicos e brilho suave |
| `accent.iris` | `#9C7DB8` | **Secundária** — Ameixa Crepuscular, social, Modo Casal |
| `accent.terracotta` | `#D1654A` | Terracota — alertas suaves, favoritos e DNF |
| `accent.sage` | `#6FA686` | Verde Sálvia — metas e leituras concluídas |
| `border.subtle` | `rgba(244, 237, 226, 0.085)` | Fios editoriais |

### Tema Claro — `Papel Pólen`

| Token | Hex / Valor | Papel |
| --- | --- | --- |
| `bg.canvas` | `#F5EFE4` | Papel Pólen — creme de livro brasileiro |
| `bg.surface` | `#FCF9F2` | Folha clara editorial |
| `bg.elevated` | `#ECE3D3` | Chips e campos suaves |
| `text.primary` | `#1F1A16` | Tinta Sépia — alto contraste |
| `text.secondary` | `#5E544B` | Metadados e autores |
| `text.muted` | `#8F8479` | Rótulos discretos |
| `accent.amber` | `#B86F19` | Latão escuro para contraste diurno |
| `accent.iris` | `#6E4F8E` | Secundária (Modo Casal / social) |
| `accent.terracotta` | `#B94E35` | Avisos e destaques |
| `accent.sage` | `#3D7A58` | Sucesso / metas concluídas |

### Raios editoriais & barras
- Raios mais contidos e literários: `--radius-xs: 5px`, `--radius-sm: 7px`, `--radius-md: 10px`, `--radius-lg: 13px`, `--radius-xl: 16px`.
- Botões (`.btn-primary`, `.btn-secondary`) em `10px`, abas/chips em `8px` e badges em `6px`.
- Barras de progresso finas (`4px`), estilo marcador de latão.

> Os tokens em CSS vivem em [`apps/web/src/styles/tokens.css`](../apps/web/src/styles/tokens.css) e os tokens compartilhados Web/Expo em [`packages/design-tokens/src/index.ts`](../packages/design-tokens/src/index.ts).

---

## 4. Tipografia

| Família | Papel | Onde usar |
| --- | --- | --- |
| **Fraunces** (`Georgia, serif`) | Editorial & Alma | Wordmark, títulos, itálicos do frontispício (`sob a luz?`), lombadas, citações, algarismos romanos (`I–IV`) e cards. |
| **Plus Jakarta Sans** | Interface & Conforto | Botões, navegação, resenhas, filtros e rótulos. |
| **JetBrains Mono** (`tabular-nums`) | Dados & Ritmo | `EX LIBRIS · 2026`, páginas (`308/733`), porcentagens, ISBN e estatísticas. |

---

## 5. Diretrizes Mobile-First & Safari iOS

- **BottomNav acoplada em fluxo flex:** `.bottom-nav-wrap` é filho flex real (`position: relative; flex-shrink: 0`) abaixo de `.app-scroll`, sem sobrepor conteúdo. A aba ativa exibe um traço superior fino em latão e o botão central `Explorar` tem formato quadrado-arredondado (`10px`).
- **Prevenção de auto-zoom no iOS Safari:**
  - Viewport com `maximum-scale=1.0, viewport-fit=cover`.
  - Regra mobile/touch garantindo `font-size: 16px !important` em todos os campos de texto (`input`, `textarea`, `select`).
  - `touch-action: manipulation` para evitar double-tap zoom em toques rápidos.
  - Listener em `window.visualViewport` oculta a BottomNav enquanto o teclado virtual está aberto (`html[data-keyboard='open']`) e reseta deslocamento externo ao fechar.
- **Scroll lock com contagem de referências (`scrollLock.ts`):** trava `.app-scroll` e `html/body` enquanto qualquer sheet/modal está aberto, bloqueia *overscroll* / *rubber-band* para o fundo e preserva o `scrollTop` exato na abertura e fechamento (inclusive em overlays aninhados como livro → lightbox).
- **Gestos nativos (`useSheetGesture.ts`):** arraste para cima/baixo no handle e expansão suave ao rolar o conteúdo.

---

## 6. Componentes Assinatura

### A. Estante Virtual em Nichos com Aparadores em L (`Bookshelf3D` + `ShelfBookend`)
- Cada andar renderiza um **nicho sombreado** com tábua em relevo em 3 madeiras: **Nogueira** (`walnut`), **Carvalho** (`oak`) e **Espresso** (`espresso`).
- **Aparadores arquitetônicos em L por prateleira (`viewBox="0 0 58 134"`):** todos os 10 temas (*Terra-Média*, *Arrakis*, *Abajur*, *Mundo Bruxo*, *Scadrial*, *Basgiath*, *Westeros*, *Prythian*, *Olimpo* e *Gatinho*) compartilham base horizontal metálica apoiada na madeira (com aba deslizando sob o livro), cantoneira interna e parede vertical encostada na lombada.
- **Capas reais na lombada** com fallback automático `onError` para lombada editorial (sem ícone de imagem quebrada).
- **Seletor inline** direto em cada prateleira e **prévia ao vivo** no editor `Personalizar prateleira`.

### B. Perfil estilo *Ex Libris* (`ProfileShelfTab`)
- Cartão com borda dupla interna, cabeçalho monoespaçado `EX LIBRIS · 2026 | @handle`, bio em itálico `Fraunces`, 3 métricas divididas por fios finos (`Lidos | Páginas | Gerar Card`) e **Top 4 Favoritos** numerado em algarismos romanos (`I`, `II`, `III`, `IV`).

### C. Estúdio de Cards Personalizável (`ShareCardStudio`)
- Exportação **PNG em alta resolução via HTML5 Canvas** em **Story 9:16**, **Feed 4:5** e **X 16:9**.
- 6 presets, **3 seletores manuais de cor**, fundo com blur da capa, selo superior editável, progresso, detalhes, moods e citação editável.

### D. Visualização de Capa em Tela Cheia (`BookProfileSheet`)
- Renderizada via `createPortal(..., document.body)` com backdrop escuro, metadados da edição e fechamento por toque fora ou `Esc`.

---

## 7. Iconografia Autoral (`Mariposa Ink & Brass`)

- **61 ícones SVG próprios** em [`apps/web/src/components/icons/`](../apps/web/src/components/icons/), 100% livre de `lucide-react`.
- Traço `1.65` arredondado + camada duotone suave adaptada ao estado ativo.
- Vitrine de referência acessível via `?dev=brand`.
