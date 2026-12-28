import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { Loader } from 'astro/loaders';
import type { CollectionName } from './schemas.ts';
import { formatIssue, readCollection, sourcePaths } from './source.ts';

export function localLoader(collection: CollectionName): Loader {
  return {
    name: `masino-lab-${collection}`,
    async load({ config, store, parseData, renderMarkdown, generateDigest, watcher, logger }) {
      const root = fileURLToPath(config.root);
      const source = sourcePaths[collection];
      const sourceFile = source.endsWith('.json');
      const watchedPath = path.join(root, sourceFile ? path.dirname(source) : source);

      async function sync() {
        const { records, issues } = await readCollection(root, collection);
        if (issues.length) throw new Error(issues.map(formatIssue).join('\n'));

        // Stage the collection before changing the store so invalid edits cannot replace good entries.
        const next = await Promise.all(records.map(async (record) => {
          const { id, body, filePath } = record;
          const data = await parseData({ id, data: record.data, filePath: path.join(root, filePath) });
          const fields = record.data;
          const visible = !('published' in fields) || (fields.published &&
            (!('showInNews' in fields) || fields.showInNews || fields.showOnHome || fields.showInGallery));
          const rendered = visible && body?.trim()
            ? await renderMarkdown(body, { fileURL: pathToFileURL(path.join(root, filePath)) })
            : undefined;
          return {
            id, data, body, filePath, rendered,
            digest: generateDigest({ data, body, filePath }),
            assetImports: rendered?.metadata?.imagePaths,
          };
        }));

        const previous = new Set(store.keys());
        for (const record of next) {
          store.set(record);
          previous.delete(record.id);
        }
        for (const id of previous) store.delete(id);
      }

      await sync();
      if (!watcher) return;

      watcher.add(watchedPath);
      let pending = Promise.resolve();
      const onChange = (file: string) => {
        const relative = path.relative(root, path.resolve(root, file)).split(path.sep).join('/');
        const matches = sourceFile ? relative === source : relative.startsWith(`${source}/`) && relative.endsWith('.md');
        // Image additions and removals can also change whether a staged collection is valid.
        const affectsImages = relative.startsWith('src/assets/') &&
          (collection === 'projects' || collection === 'people' || collection === 'news' || collection === 'pages');
        if (matches || affectsImages) {
          pending = pending.then(sync).catch((error: Error) => logger.error(error.message));
        }
      };
      watcher.on('add', onChange);
      watcher.on('change', onChange);
      watcher.on('unlink', onChange);
    },
  };
}
