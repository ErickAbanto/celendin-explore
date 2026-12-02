const { spawn } = require('child_process');
const path = require('path');

// 1. Inicia el Backend (Express + TypeScript conectado a MongoDB Atlas)
const tsxCli = path.join(__dirname, 'backend', 'node_modules', 'tsx', 'dist', 'cli.mjs');
const backend = spawn(process.execPath, [tsxCli, 'watch', 'index.ts'], {
  cwd: path.join(__dirname, 'backend'),
  stdio: ['ignore', 'inherit', 'inherit'],
});

// 2. Inicia el Frontend (Expo)
const rawArgs = process.argv.slice(2);
const extraArgs = rawArgs[0] === 'start' ? rawArgs.slice(1) : rawArgs;
const expoCli = path.join(__dirname, 'frontend', 'node_modules', 'expo', 'bin', 'cli');

const frontend = spawn(process.execPath, [expoCli, 'start', ...extraArgs], {
  cwd: path.join(__dirname, 'frontend'),
  stdio: 'inherit',
});

function cleanup() {
  if (!backend.killed) backend.kill();
  if (!frontend.killed) frontend.kill();
}

process.on('SIGINT', () => {
  cleanup();
  process.exit(0);
});
process.on('SIGTERM', () => {
  cleanup();
  process.exit(0);
});

frontend.on('exit', (code) => {
  cleanup();
  process.exit(code || 0);
});
