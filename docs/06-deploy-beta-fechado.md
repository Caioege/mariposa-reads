# Guia de Publicação — Teste Fechado (v1.0.0-beta)

O Mariposa agora roda em **servidor único de produção**: a API Fastify (`apps/api`) entrega tanto os endpoints `/api/*` quanto o aplicativo Web PWA compilado (`apps/web/dist`) com proteção Bearer em todas as rotas privadas e isolamento completo por usuário.

---

## Opção 1 — Publicar hoje direto do seu PC (com link HTTPS)

Ideal para rodar um **teste fechado rápido** com amigos e familiares sem custo de servidor.

1. Gere o build de produção:
   ```powershell
   npm run build
   ```
2. Confirme que `apps/api/.env` tem um `AUTH_SECRET` forte e `NODE_ENV=production`:
   ```env
   NODE_ENV=production
   DATABASE_URL="mysql://root:SUA_SENHA@localhost:3306/mariposa"
   PORT=3333
   AUTH_SECRET="COLE_UMA_CHAVE_ALEATORIA_DE_64_CHARS"
   SERVE_WEB=true
   ```
   > Para gerar a chave:
   > ```powershell
   > node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   > ```
3. Suba o servidor único:
   ```powershell
   npm start
   ```
   O app ficará acessível em `http://localhost:3333/`.
4. Exponha com HTTPS público usando o **Cloudflare Tunnel** (gratuito):
   ```powershell
   cloudflared tunnel --url http://localhost:3333
   ```
   Compartilhe a URL `https://*.trycloudflare.com` gerada com seus testadores.

---

## Opção 2 — Deploy em nuvem 24/7 (Railway / Render + MySQL)

1. Crie um banco **MySQL 8.0** gerenciado (Railway MySQL, PlanetScale, Aiven ou TiDB Serverless).
2. Configure o serviço Web/Node com as variáveis:
   - `NODE_ENV=production`
   - `DATABASE_URL` (connection string do MySQL gerenciado)
   - `AUTH_SECRET` (chave aleatória longa)
   - `PORT` (fornecido pela plataforma ou `3333`)
   - `SERVE_WEB=true`
   - `GOOGLE_BOOKS_API_KEY` *(opcional, melhora busca de capas brasileiras)*
   - `GOOGLE_CLIENT_ID` *(opcional, ativa botão "Continuar com Google")*
   - `APPLE_CLIENT_ID` *(opcional, ativa "Continuar com a Apple" no iOS)*
3. Comandos de build e inicialização:
   - **Build:** `npm install && npm run prisma:generate --workspace=@mariposa/api && npm run build`
   - **Release / Migração:** `npm --workspace=@mariposa/api exec prisma db push`
   - **Start:** `npm start`

> **Dica:** para o primeiro teste fechado em nuvem, **não** rode `seed.ts` em produção se quiser que a comunidade comece apenas com seus testadores reais.

---

## Como os testadores instalam no celular

O Mariposa já inclui `manifest.webmanifest` e meta tags PWA para tela cheia:

- **iPhone (Safari):** abra o link → toque em **Compartilhar** → **Adicionar à Tela de Início**.
- **Android (Chrome):** abra o link → toque no menu `⋮` → **Instalar aplicativo** (ou **Adicionar à tela inicial**).

---

## Checklist antes de enviar o convite

- [ ] `AUTH_SECRET` aleatório definido em `apps/api/.env`
- [ ] `NODE_ENV=production`
- [ ] Cadastro de nova conta funcionando e estante inicial vazia (isolada)
- [ ] Exportação CSV/JSON funcionando via **Mais → Importar & Backup**
- [ ] Rota secreta de referência visual (só para você): adicione `?dev=brand` à URL para abrir o guia de marca
