import { cp, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const projectFiles = ['astro.config.mjs', 'package.json', 'tsconfig.json', 'public', 'src', 'scripts/validate.ts'];

export async function fixtureWorkspace({ populated = true } = {}) {
  const directory = await mkdtemp(path.join(tmpdir(), 'masino-fixtures-'));
  const dispose = () => rm(directory, { recursive: true, force: true });
  try {
    const content = path.join(root, 'src/content');
    await Promise.all(projectFiles.map((file) => cp(path.join(root, file), path.join(directory, file), {
      recursive: true,
      filter: (source) => !populated || source !== content,
    })));
    await symlink(path.join(root, 'node_modules'), path.join(directory, 'node_modules'), 'dir');
    if (populated) {
      await cp(path.join(root, 'tests/fixtures/src'), path.join(directory, 'src'), { recursive: true });
    }
    return { directory, dispose };
  } catch (error) {
    await dispose();
    throw error;
  }
}
