import { spawn } from 'node:child_process';
import { once } from 'node:events';
import path from 'node:path';
import { fixtureWorkspace } from './fixture-workspace.mjs';

const { directory, dispose } = await fixtureWorkspace();
console.log(`Synthetic fixture workspace: ${directory}`);
const args = process.argv.slice(2);
const child = spawn(process.execPath, [
  path.join(directory, 'node_modules/astro/bin/astro.mjs'),
  'dev', '--ignore-lock', '--host', '127.0.0.1', ...args,
], { cwd: directory, stdio: 'inherit', env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } });

const stop = () => child.kill();
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
try {
  const [status] = await once(child, 'exit');
  process.exitCode = status ?? 0;
} finally {
  process.off('SIGINT', stop);
  process.off('SIGTERM', stop);
  await dispose();
}
