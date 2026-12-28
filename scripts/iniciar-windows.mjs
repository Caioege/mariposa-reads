import { spawn } from 'node:child_process';
import { createWriteStream, existsSync, mkdirSync, openSync, readFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const CONTROL_PORT = 47812; // Entre Nós usa 47811
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
process.chdir(root);

mkdirSync(path.join(root, 'logs'), { recursive: true });
const logFd = openSync(path.join(root, 'logs', 'inicializacao.log'), 'a');
const log = createWriteStream(null, { fd: logFd, autoClose: false });
const write = (message) => log.write(`[${new Date().toLocaleString('pt-BR')}] ${message}\n`);

function loadEnvFile(filePath) {
  const loaded = {};
  if (!existsSync(filePath)) return loaded;
  const content = readFileSync(filePath, 'utf8');
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIdx = line.indexOf('=');
    if (eqIdx <= 0) continue;
    const key = line.slice(0, eqIdx).trim();
    let value = line.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    loaded[key] = value;
  }
  return loaded;
}

const guard = net.createServer();
guard.on('error', () => {
  write('O Mariposa já parece estar iniciado, ou a porta de controle 47812 está ocupada.');
  log.end();
});

guard.listen(CONTROL_PORT, '127.0.0.1', () => {
  start().catch((error) => {
    write(`Falha ao iniciar Mariposa: ${error.message}`);
    guard.close();
    log.end();
    process.exitCode = 1;
  });
});

async function start() {
  const fileEnv = loadEnvFile(path.join(root, 'apps', 'api', '.env'));
  const merged = { ...fileEnv, ...process.env };

  const configuredUrl = merged.DATABASE_URL;
  if (!configuredUrl) {
    throw new Error('Configure DATABASE_URL em apps/api/.env.');
  }

  let database;
  try {
    database = new URL(configuredUrl);
  } catch {
    throw new Error('A URL do banco DATABASE_URL em apps/api/.env é inválida.');
  }
  if (database.hostname === 'host.docker.internal') {
    database.hostname = '127.0.0.1';
  }

  const port = String(merged.PORT || '3333');
  const env = {
    ...merged,
    DATABASE_URL: database.toString(),
    NODE_ENV: 'production',
    SERVE_WEB: 'true',
    PORT: port,
  };

  const run = (scriptRel, args, cwd = root) =>
    spawn(process.execPath, [path.join(root, scriptRel), ...args], {
      cwd,
      env,
      windowsHide: true,
      stdio: ['ignore', logFd, logFd],
    });

  write('Aguardando o MySQL e validando o schema do Mariposa.');
  let schemaReady = false;
  for (let attempt = 1; attempt <= 12; attempt += 1) {
    const child = run('node_modules/prisma/build/index.js', [
      'db',
      'push',
      '--skip-generate',
      '--schema=apps/api/prisma/schema.prisma',
    ]);
    const code = await new Promise((resolve, reject) => {
      child.on('error', reject);
      child.on('exit', resolve);
    });
    if (code === 0) {
      schemaReady = true;
      break;
    }
    write(`Não foi possível preparar o banco (tentativa ${attempt}/12).`);
    if (attempt < 12) {
      await new Promise((resolve) => setTimeout(resolve, 10000));
    }
  }

  if (!schemaReady) {
    throw new Error('Verifique se o MySQL80 está ligado e se DATABASE_URL está correta.');
  }

  const distIndex = path.join(root, 'apps', 'web', 'dist', 'index.html');
  if (!existsSync(distIndex)) {
    write('apps/web/dist não encontrado; executando build do Web PWA...');
    const buildChild = run('node_modules/vite/bin/vite.js', ['build'], path.join(root, 'apps', 'web'));
    const buildCode = await new Promise((resolve, reject) => {
      buildChild.on('error', reject);
      buildChild.on('exit', resolve);
    });
    if (buildCode !== 0) {
      throw new Error(`Build do Web PWA falhou (código ${buildCode}).`);
    }
  }

  write(`Iniciando servidor unificado do Mariposa (API + Web PWA) na porta ${port}.`);

  const children = new Set();
  const launch = () => {
    const child = run('node_modules/tsx/dist/cli.mjs', ['src/server.ts'], path.join(root, 'apps', 'api'));
    children.add(child);
    child.on('error', (error) => write(`Mariposa server erro: ${error.message}`));
    child.on('exit', (code) => {
      children.delete(child);
      write(`Mariposa encerrou (código ${code}); tentando reiniciar em 5s.`);
      setTimeout(launch, 5000);
    });
  };
  launch();

  const stop = () => {
    for (const child of children) child.kill();
    guard.close();
    log.end();
    process.exit();
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);

  write(`Mariposa pronto em http://localhost:${port} (aponte o Cloudflare Tunnel para http://localhost:${port}).`);
}
