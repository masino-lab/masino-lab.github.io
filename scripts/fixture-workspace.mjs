import { cp, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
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
    const excluded = populated ? [content] : ['projects', 'people', 'news'].map((collection) => path.join(content, collection));
    await Promise.all(projectFiles.map((file) => cp(path.join(root, file), path.join(directory, file), {
      recursive: true,
      filter: (source) => !excluded.includes(source),
    })));
    await symlink(path.join(root, 'node_modules'), path.join(directory, 'node_modules'), 'dir');
    if (populated) {
      await cp(path.join(root, 'tests/fixtures/src'), path.join(directory, 'src'), { recursive: true });
    } else {
      await writeFile(path.join(directory, 'src/data/publications.json'), '[]\n');
      const siteFile = path.join(directory, 'src/data/site.json');
      const site = JSON.parse(await readFile(siteFile, 'utf8'));
      delete site.piId;
      await writeFile(siteFile, JSON.stringify(site));
    }
    return { directory, dispose };
  } catch (error) {
    await dispose();
    throw error;
  }
}
