# 03 — Funcionalidades e Roadmap

## 1. Módulos do Produto

### 📖 Diário de Leitura sem Atrito
- **Check-in em 1 toque:** botões rápidos (`+15`, `+30 pág`) e barra de progresso na ficha do livro.
- **Formatos:** `Físico`, `E-book` e `Audiobook`.
- **Avaliação com meia-estrela (`0.5–5.0`) + critérios opcionais:** painel expansível com notas de `1–5` para **Enredo**, **Personagens**, **Escrita** e **Ritmo**, além de *moods* (*Emocionante*, *Poético*, *Viciante*, *Tenso*, *Aconchegante*, *Reflexivo*, *Divertido*, *Sombrio*).
- **Releituras reais:** histórico separado por leitura (`readCount`, datas de início e término).
- **DNF sem culpa ("Larguei"):** status próprio preservando páginas lidas.
- **Citações e notas:** trechos com número da página e marcação de **spoiler** opcional.
- **Abajur Coletivo (salas de foco):** cronômetro noturno integrado às salas ao vivo (*Corujão Literário*, *Sprint 25 min*, *Clube de Fantasia*) com contador de leitores focados no momento.

### 🔥 Feed da Comunidade, Seguir Leitores & Enquetes
- **Cronológico e sem algoritmo barulhento:** filtros por *Tudo*, *Seguindo*, *Na minha fila* (`tbr`), *Resenhas*, *Citações*, *Progresso* e *Meu histórico*.
- **Seguir leitores:** painel **Leitores** no Feed para seguir/deixar de seguir contas reais com contagem de seguidores e livros.
- **Enquetes literárias:** criação rápida puxando livros da fila/leitura (`PollCreatorSheet`), votação em tempo real com barras percentuais e exclusão pelo autor.
- **Escudo de spoilers:** blur automático com botão **"Revelar"** em resenhas e comentários marcados como spoiler.

### 💞 Leitura a Dois (Modo Casal / Buddy Read)
- **Barra comparativa** de progresso entre parceiros da comunidade.
- **Notas seladas contra spoilers** até a página combinada (`spoilerPage`).

### 🪵 Perfil *Ex Libris* & Estante Virtual com Aparadores em L
- **Cabeçalho *Ex Libris*** com upload real de **foto de perfil** (`/api/avatars/:file`), bio em itálico, métricas divididas por fios finos e **Top 4 Favoritos** com algarismos romanos (`I–IV`).
- **Estante em nichos com lombadas reais:**
  - Prateleiras padrão (*Lendo agora*, *Favoritos*, *Fila / TBR*) e prateleiras personalizadas livres (públicas ou privadas, com reordenação de livros e andares).
  - **Aparadores arquitetônicos em L por prateleira** (10 temas de sagas + opção *Nenhum*) e **acabamento de madeira individual** (*Nogueira*, *Carvalho*, *Espresso*).
  - **Seletor rápido inline** em cada andar e **prévia ao vivo** no editor `Personalizar prateleira`.
- **Visões extras:** **Mapa de Autores** (agrupamento com média e atalho para explorar mais) e **Linha do Tempo Mensal** (*Por mês*).

### ✍️ Obras Manuais, Fanfics, Webnovels & HQs
- Cadastro completo para obras sem ISBN via **+ Manual / Fic** (`ManualWorkSheet`): escolha do tipo (`Livro`, `Fanfic`, `Webnovel`, `HQ / Mangá`), **upload de capa própria** (`/api/covers/:file`), cor da lombada, fandom/tags, link externo (AO3, Wattpad, Spirit) e vínculo de **série/saga + volume**.

### 🔎 Catálogo em Cascata & Página Completa do Livro
- Ordem de busca e enriquecimento:
  1. Cache local no **MySQL** (com higienização de caracteres de controle MARC).
  2. **Apple Books BR** (`itunes.apple.com`, capas `600×900` e sinopses em PT-BR).
  3. **Google Books API** (com fallback automático `zoom=2 → zoom=1` no proxy).
  4. **BrasilAPI ISBN** para edições nacionais (`85`/`65`).
  5. **Open Library API** (apenas quando `cover_i` existe — sem URLs `/b/isbn/` especulativas).
- **Scanner de código de barras (ISBN)** pela câmera.
- **Faixa de volumes da mesma série/saga** no `BookProfileSheet` e **capa em tela cheia** (lightbox via portal).

### 📸 Estúdio de Cards & Retrospectiva PNG
- Exportação **HTML5 Canvas** em **Story (9:16)**, **Feed (4:5)** e **X (16:9)** com 6 presets, 3 seletores manuais de cor, blur da capa, selo superior, progresso, detalhes, moods e citação editável.
- **Retrospectiva anual** com gráfico de 12 meses e mosaico de capas exportável em PNG.

### 🔄 Importação & Exportação
- **Assistente Guiado do Skoob em 3 etapas** (`SkoobMigrationWizard`), CSVs (Goodreads/StoryGraph/Genérico), destaques do **Kindle** (`My Clippings.txt`), sync **Hardcover (GraphQL)** com criptografia **AES-256-GCM**, e exportação completa em CSV/JSON.

### 📱 Polimento Mobile & iOS Safari PWA
- **Scroll lock com contagem de referências** atrás de modais/sheets (com preservação exata de `scrollTop`).
- **Prevenção de zoom automático no Safari iOS** (`font-size: 16px` em inputs, `maximum-scale=1.0`, `touch-action: manipulation`).
- **BottomNav acoplada em fluxo flex** com ocultação automática ao abrir o teclado virtual.

---

## 2. Roadmap e Status (`v1.0.0-beta.1`)

| Fase | Status | Entregas principais |
| --- | :---: | :--- |
| **Fase 0 — Fundação & Branding** | ✅ Concluída | Docs, logos SVG, tokens e parsers compartilhados. |
| **Fase 1 — MVP Real (Web PWA + MySQL)** | ✅ Concluída | Fastify + Prisma no `MySQL80`, busca em cascata e cache de capas em 2 níveis. |
| **Fase 2 — Social, Casal & Importadores** | ✅ Concluída | Auth (`scrypt` + HMAC), OAuth Google/Apple (iOS), Modo Casal, Scanner ISBN, Modo Abajur, Retrospectiva PNG, Kindle e Hardcover Sync. |
| **Fase 3 — App Nativo (Expo)** | ✅ Concluída | App React Native em `apps/mobile` reaproveitando `@mariposa/design-tokens` e `@mariposa/shared`. |
| **v1.0.0-beta.1 — Ateliê & Comunidade** | ✅ Concluída | Identidade editorial **Ateliê Mariposa**, 61 ícones autorais, **aparadores em L por prateleira**, madeiras individuais, foto de perfil, tema sincronizado MySQL + `localStorage`, **Apple Books BR**, 8 recursos de comunidade, lightbox em tela cheia, Estúdio de Cards avançado, scroll lock, blindagem iOS Safari e servidor persistente no Windows. |

---

## 3. O que propositalmente NÃO entra agora

- Feed algorítmico barulhento ou ranking competitivo de quem lê mais.
- Anúncios ou banners agressivos.
- Scraping invasivo com senha de usuário em servidores do Mariposa.
