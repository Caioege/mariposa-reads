# Guia de Publicação — Teste Fechado (`v1.0.0-beta.1`)

O Mariposa roda em **servidor único de produção**: a API Fastify (`apps/api`) entrega tanto os endpoints `/api/*` quanto o aplicativo Web PWA compilado (`apps/web/dist`), com proteção Bearer em todas as rotas privadas, isolamento completo por usuário e cabeçalhos anti-cache para HTML/manifest.

---

## Opção 1 — Rodar persistente no Windows + Cloudflare Tunnel (recomendado para Beta fechado)

Ideal para manter o app no ar sem custo de servidor e expor com HTTPS público via Cloudflare Tunnel.

1. Gere o build de produção:
   ```powershell
   npm run build
   ```
2. Confirme `apps/api/.env` com `AUTH_SECRET` forte e `NODE_ENV=production`:
   ```env
   NODE_ENV=production
   DATABASE_URL="mysql://root:SUA_SENHA@localhost:3306/mariposa"
   PORT=3333
   AUTH_SECRET="COLE_UMA_CHAVE_ALEATORIA_DE_64_CHARS"
   SERVE_WEB=true
   ```
   > Gerar chave aleatória:
   > ```powershell
   > node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   > ```
3. **Inicialização silenciosa em segundo plano (com auto-restart):**
   - Execute `iniciar-mariposa.vbs` (ou copie para a pasta `Startup` do Windows para subir automaticamente ao ligar o PC).
   - O supervisor [`scripts/iniciar-windows.mjs`](../scripts/iniciar-windows.mjs) escuta na porta de controle `127.0.0.1:47812`, mantém a API/Web rodando em `http://127.0.0.1:3333`, reinicia automaticamente em 5s se cair e grava logs em `logs/inicializacao.log`.
   - Ao atualizar o schema Prisma no Windows, pare primeiro o supervisor (`47812`) e depois o servidor (`3333`) antes de rodar `prisma db push` / `prisma generate`.
4. Exponha com HTTPS usando o **Cloudflare Tunnel**:
   ```powershell
   cloudflared tunnel --url http://127.0.0.1:3333
   ```
   *(Ou aponte um hostname fixo do seu túnel Cloudflare para `http://127.0.0.1:3333`.)*

---

## Opção 2 — Deploy em nuvem 24/7 (Railway / Render + MySQL)

1. Crie um banco **MySQL 8.0** gerenciado (Railway MySQL, Aiven ou TiDB Serverless).
2. Configure as variáveis:
   - `NODE_ENV=production`
   - `DATABASE_URL`
   - `AUTH_SECRET`
   - `PORT` (fornecido pela plataforma ou `3333`)
   - `SERVE_WEB=true`
   - `GOOGLE_BOOKS_API_KEY` *(opcional — Apple Books BR e BrasilAPI já funcionam sem chave)*
   - `GOOGLE_CLIENT_ID` *(opcional — ativa "Continuar com Google")*
   - `APPLE_CLIENT_ID` *(opcional — ativa "Continuar com a Apple" no iOS)*
3. Comandos:
   - **Build:** `npm install && npm run prisma:generate --workspace=@mariposa/api && npm run build`
   - **Release / Migração:** `npm --workspace=@mariposa/api exec prisma db push`
   - **Start:** `npm start`

---

## Como instalar no celular (PWA)

- **iPhone (Safari):** abra o link → **Compartilhar** → **Adicionar à Tela de Início**.
  - O app já inclui proteções específicas para iOS Safari: prevenção de zoom automático ao digitar (`font-size: 16px` nos inputs + `maximum-scale=1.0`), `touch-action: manipulation`, BottomNav em fluxo flex que recolhe ao abrir o teclado virtual e `Cache-Control: no-store` no HTML.
  - Se estiver atualizando uma versão antiga instalada, remova o atalho antigo da Tela de Início e adicione novamente.
- **Android (Chrome):** abra o link → menu `⋮` → **Instalar aplicativo**.

---

## Checklist antes de enviar o convite

- [ ] `AUTH_SECRET` aleatório definido em `apps/api/.env`
- [ ] `NODE_ENV=production` e `SERVE_WEB=true`
- [ ] `GET /api/health` retornando `"storage": "mysql"` e `"databaseConnected": true`
- [ ] Cabeçalho `Cache-Control: no-store` verificado em `/`
- [ ] Exportação CSV/JSON funcionando em **Mais → Importar & Backup**
- [ ] Guia visual interno acessível apenas por `?dev=brand`
