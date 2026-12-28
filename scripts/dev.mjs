import { spawn } from 'node:child_process';

const isWin = process.platform === 'win32';

const commands = [
  { name: 'api', cmd: 'npm run dev --workspace=@mariposa/api' },
  { name: 'web', cmd: 'npm run dev --workspace=@mariposa/web' },
];

const procs = commands.map(({ name, cmd }) => {
  const child = isWin
    ? spawn('cmd.exe', ['/d', '/s', '/c', cmd], { stdio: ['inherit', 'pipe', 'pipe'] })
    : spawn('sh', ['-c', cmd], { stdio: ['inherit', 'pipe', 'pipe'] });

  const prefix = `[${name}] `;
  child.stdout.on('data', (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line.trim()) process.stdout.write(`${prefix}${line}\n`);
    }
  });
  child.stderr.on('data', (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line.trim()) process.stderr.write(`${prefix}${line}\n`);
    }
  });
  child.on('exit', (code) => {
    if (code !== null && code !== 0) {
      process.stderr.write(`${prefix}encerrou com código ${code}\n`);
    }
  });

  return child;
});

function shutdown() {
  for (const child of procs) {
    if (!child.killed) {
      if (isWin && child.pid) {
        spawn('taskkill', ['/PID', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
      } else {
        child.kill('SIGTERM');
      }
    }
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
