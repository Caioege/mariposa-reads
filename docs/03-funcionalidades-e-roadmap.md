# 03 — Funcionalidades e Roadmap

## 1. Módulos do Produto

### 📖 Diário de Leitura sem Atrito
- **Check-in em 1 toque:** botões rápidos (`+10`, `+20`, `+30 pág`), entrada por página exata ou porcentagem.
- **Formatos:** `Físico`, `E-book` e `Audiobook` (com suporte a progresso por porcentagem/tempo).
- **Avaliação com meia-estrela:** escala de `0.5` a `5.0` (supera o limite de estrelas inteiras do Goodreads/Skoob).
- **Releituras reais:** histórico separado por leitura (`readCount`, datas de início e término de cada vez).
- **DNF sem culpa ("Larguei"):** status próprio com motivo opcional (ex.: *não era o momento*, *ritmo lento*), mantendo páginas lidas registradas.
- **Citações e notas:** salvar trechos com número da página e marcação de **spoiler** opcional.
- **Clima e ritmo (opcionais):** tags leves estilo StoryGraph (*aconchegante*, *tenso*, *reflexivo*, *rápido*).
- **Modo Abajur:** cronômetro noturno integrado para registrar sessões de leitura e atualizar o progresso automaticamente.

### 🔥 Feed da Comunidade & Escudo de Spoilers
- **Cronológico e calmo:** filtros por *Tudo*, *Resenhas*, *Citações*, *Progresso* e *Meu histórico*.
- **Proteção contra spoilers:** resenhas e comentários marcados com spoiler aparecem com blur suave e botão **"Revelar"**.
- **Interações:** curtidas otimistas e comentários persistidos no MySQL; tocar em qualquer livro abre a ficha completa (`BookProfileSheet`).

### 💞 Leitura a Dois (Modo Casal / Buddy Read)
Pensado especialmente para quem lê junto com o par ou um pequeno grupo de amigos:
- **Barra comparativa:** mostra em que página cada pessoa está no mesmo livro.
- **Notas com selo anti-spoiler:** comentários vinculados a uma página só são desbloqueados para a outra pessoa quando ela alcançar aquela página.
- **Fila compartilhada:** lista *"Pra ler juntos"* para escolher o próximo livro sem sair do app.
- **Reações discretas:** incentivo quando o outro avança na leitura (*"Boa noite boa de leitura!"*).

### 🪵 Perfil Instagramável & Estante Virtual com Lombadas
- **Cabeçalho editorial:** avatar, `@handle`, bio curta, meta anual, total de páginas e sequência de leitura.
- **Top 4 Favoritos (estilo Letterboxd):** quatro capas de destaque fixadas no topo do perfil.
- **Estante por lombadas reais:**
  - Prateleiras padrão: `Favoritos`, `Lendo`, `Fila / TBR`, `Lidos` do ano.
  - Prateleiras customizadas livres (ex.: *Nacionais*, *Sci-Fi*, *Lidos juntos*), públicas ou privadas, com reordenação de livros e andares.
  - Espessura baseada em páginas, altura variada, arte real da capa na lombada e escolha de madeira (*Nogueira*, *Carvalho*, *Espresso*).
- **Alternância Lombadas ↔ Grade de Capas** em um toque.

### 📸 Estúdio de Cards Compartilháveis
- Gerar imagens nítidas para **Stories (9:16)**, **Feed (4:5)** e **X / Twitter (16:9)**.
- Escolher tema visual (**Meia-Noite**, **Papel Editorial**, **Cor do Livro**), exibir ou ocultar citação e avaliação.
- Compartilhamento nativo (`Web Share API` / Share Sheet do React Native) ou download PNG.
- **Calendário mensal de capas** e **Retrospectiva Anual** exportável em PNG já integrados em `StatsRetrospectiveSheet`.

### 🔎 Catálogo Brasileiro & Descoberta
- Cascata de busca por ISBN e título/autor:
  1. Cache local no **MySQL** (rápido e consistente).
  2. **BrasilAPI ISBN** (`/api/isbn/v1/{isbn}`) para prefixos `85`/`65` e edições nacionais.
  3. **Google Books API** (excelente para sinopses em português e capas).
  4. **Open Library API** (fallback aberto).
- **Scanner de código de barras (ISBN)** pela câmera no PWA / Expo.
- **Cadastro manual** sempre disponível para livros independentes, edições de clube ou mangás/quadrinhos.

### 🔄 Importação & Exportação
Detalhado em [04-importacao-e-sincronizacao.md](04-importacao-e-sincronizacao.md).

---

## 2. Roadmap e Status (`v1.0.0-beta`)

| Fase | Status | Entregas principais |
| --- | :---: | :--- |
| **Fase 0 — Fundação & Branding** | ✅ Concluída | Docs completas (`docs/`), logos SVG (`brand/`), tokens e tipos compartilhados (`packages/`), schema MySQL (`apps/api/prisma/`). |
| **Fase 1 — MVP Real (Web PWA + MySQL)** | ✅ Concluída | API Fastify + Prisma conectada ao `MySQL80`, busca em cascata (BrasilAPI + Google Books + Open Library), cache de capas em 2 níveis e persistência do catálogo. |
| **Fase 2 — Social, Casal & Importadores** | ✅ Concluída | Modo Casal (Buddy Read com anti-spoiler), importadores Skoob/Goodreads/StoryGraph/Kindle, Hardcover GraphQL Sync (AES-256-GCM), Modo Abajur e Retrospectiva PNG. |
| **Fase 3 — App Nativo (Expo / React Native)** | ✅ Concluída | App React Native em `apps/mobile` reaproveitando `@mariposa/design-tokens` e `@mariposa/shared`, scanner nativo `expo-camera` e estante de lombadas. |
| **v1.0.0-beta — Teste Fechado** | ✅ Concluída | Tela de boas-vindas/cadastro, isolamento multi-usuário na API, **61 ícones autorais Mariposa Ink**, lombadas com capas reais, página completa do livro, Feed + Escudo de Spoilers e servidor único de produção. |

---

## 3. O que propositalmente NÃO entra agora (para manter o foco)

- Feed algorítmico barulhento ou ranking competitivo de quem lê mais (nosso Feed é 100% cronológico e focado em comunidade).
- Anúncios, pop-ups ou banners de venda agressivos.
- Loja própria de livros no MVP (pode existir apenas link discreto/opcional no futuro).
- Scraping invasivo com senha de usuário em servidores do Mariposa.
