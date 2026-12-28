import { readFile, readdir, realpath, stat } from 'node:fs/promises';
import path from 'node:path';
import { isScalar, parseDocument } from 'yaml';
import { id as recordId, schemas, type CollectionName, type Content, type ContentImage } from './schemas.ts';

export const sourcePaths = {
  projects: 'src/content/projects',
  people: 'src/content/people',
  publications: 'src/data/publications.json',
  news: 'src/content/news',
  themes: 'src/data/research-themes.json',
  pages: 'src/content/pages',
  site: 'src/data/site.json',
} satisfies Record<CollectionName, string>;

const collectionNames = Object.keys(sourcePaths) as CollectionName[];
const assetRoot = 'src/assets';
const assetExtension = /\.(apng|avif|gif|jpe?g|png|svg|webp|tiff)$/i;

export interface Issue {
  severity: 'error' | 'warning';
  collection: CollectionName;
  path: string;
  id?: string;
  field: string;
  message: string;
}

export interface RecordSource<K extends CollectionName> {
  id: string;
  data: Content<K>;
  filePath: string;
  row?: number;
  body?: string;
}

export type SourceData = { [K in CollectionName]: RecordSource<K>[] };

interface SourceResult<K extends CollectionName> {
  records: RecordSource<K>[];
  issues: Issue[];
}

type FieldPath = readonly PropertyKey[];

function showField(keys: FieldPath) {
  return keys.map((key, index) =>
    typeof key === 'number' ? `[${key}]` : `${index ? '.' : ''}${String(key)}`,
  ).join('') || '(record)';
}

export function recordIssue(
  collection: CollectionName, record: Pick<RecordSource<CollectionName>, 'id' | 'filePath' | 'row'>,
  field: FieldPath, message: string, severity: Issue['severity'] = 'error',
): Issue {
  return {
    severity, collection, path: record.filePath, id: record.id || undefined,
    field: showField(record.row === undefined ? field : [record.row, ...field]), message,
  };
}

export function formatIssue(issue: Issue) {
  const label = [issue.collection, issue.id].filter(Boolean).join('/');
  return `[CONTENT ${issue.severity.toUpperCase()}] ${issue.path} (${label}) ${issue.field}: ${issue.message}`;
}

function isWithin(root: string, file: string) {
  const relative = path.relative(root, file);
  return relative !== '' && relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
}

export function assetPath(filePath: string, src: string) {
  return path.posix.normalize(path.posix.join(path.posix.dirname(filePath), src));
}

async function validateImage(root: string, file: string, { src }: ContentImage) {
  const local = assetPath(file, src);
  if (/^(\/|\\|[a-z][a-z0-9+.-]*:)/i.test(src) || src.includes('\\') ||
      !local.startsWith(`${assetRoot}/`)) {
    return 'Use a path relative to this Markdown file that resolves inside src/assets/.';
  }
  if (!assetExtension.test(local)) return 'Use a supported local raster or SVG image.';
  try {
    const absolute = path.join(root, local);
    const realAssetRoot = await realpath(path.join(root, assetRoot));
    if (!isWithin(await realpath(root), realAssetRoot) || !isWithin(realAssetRoot, await realpath(absolute))) {
      return 'Image resolves outside the permitted asset directory.';
    }
    if (!(await stat(absolute)).isFile()) return 'Image path must point to a file.';
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    return code === 'ENOENT' ? `Image file does not exist: ${local}.` : `Cannot read image: ${local} (${code ?? 'unknown error'}).`;
  }
}

async function markdownFiles(root: string, relative: string): Promise<string[]> {
  let entries;
  try {
    entries = await readdir(path.join(root, relative), { withFileTypes: true });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }
  const files: string[] = [];
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const file = path.posix.join(relative, entry.name);
    if (entry.isDirectory()) files.push(...await markdownFiles(root, file));
    if (entry.isFile() && entry.name.endsWith('.md')) files.push(file);
  }
  return files.sort();
}

function unpackMarkdown(content: string) {
  const source = content.replace(/^\uFEFF/, '');
  const match = /^---[ \t]*\r?\n([\s\S]*?)^---[ \t]*(?:\r?\n|$)/m.exec(source);
  if (!match || match.index !== 0) throw new Error('Expected YAML front matter between two --- lines.');
  const yaml = parseDocument(match[1]);
  if (yaml.errors.length) throw new Error(yaml.errors[0].message);
  const date = yaml.get('date', true);
  return {
    raw: yaml.toJS() as unknown,
    body: source.slice(match[0].length),
    plainDate: isScalar(date) && typeof date.value === 'string' && date.type === 'PLAIN',
  };
}

export async function readCollection<K extends CollectionName>(root: string, collection: K): Promise<SourceResult<K>> {
  const records: RecordSource<K>[] = [];
  const issues: Issue[] = [];
  const firstPath = new Map<string, string>();
  const relative = sourcePaths[collection];

  async function add(raw: unknown, filePath: string, row?: number, body?: string, plainDate = false) {
    const key = collection === 'site' ? 'site' : (raw as { id?: unknown } | null)?.id;
    const identity = { id: typeof key === 'string' ? key : '', filePath, row };
    const report = (field: FieldPath, message: string) => issues.push(recordIssue(collection, identity, field, message));

    if (recordId.safeParse(key).success) {
      const location = row === undefined ? filePath : `${filePath}[${row}]`;
      const previous = firstPath.get(identity.id);
      if (previous) report(['id'], `Duplicate ID "${identity.id}". First declared in ${previous}.`);
      else firstPath.set(identity.id, location);
    }

    const check = schemas[collection].safeParse(raw);
    if (!check.success) {
      for (const issue of check.error.issues) {
        if (issue.code === 'unrecognized_keys') {
          issue.keys.forEach((key) => report([...issue.path, key], 'Unknown field.'));
        } else {
          report(issue.path, issue.message);
        }
      }
      return;
    }

    if (plainDate && collection === 'news') report(['date'], 'Quote the event date or month in YAML.');
    if (collection === 'projects' && !body?.trim()) report(['body'], 'Project description is required.');
    if (collection === 'news') {
      const event = check.data as Content<'news'>;
      if (event.published && (event.showOnHome || event.showInNews) && !event.summary && !body?.trim()) {
        report(['summary'], 'Provide a summary or a nonempty Markdown body for Home or News.');
      }
      for (const [index, photo] of event.photos.entries()) {
        const message = await validateImage(root, filePath, photo);
        if (message) report(['photos', index, 'src'], message);
      }
    }

    if (collection === 'projects' || collection === 'people' || collection === 'pages') {
      const { image } = check.data as Content<'projects'> | Content<'people'> | Content<'pages'>;
      if (image) {
        const message = await validateImage(root, filePath, image);
        if (message) report(['image', 'src'], message);
      }
    }
    records.push({ ...identity, data: check.data as Content<K>, body });
  }

  if (relative.endsWith('.json')) {
    try {
      const raw: unknown = JSON.parse(await readFile(path.join(root, relative), 'utf8'));
      if (collection === 'site') await add(raw, relative);
      else if (Array.isArray(raw)) {
        for (const [row, item] of raw.entries()) await add(item, relative, row);
      } else {
        throw new Error('Expected a JSON array of records.');
      }
    } catch (error) {
      issues.push(recordIssue(collection, { id: '', filePath: relative }, [], (error as Error).message));
    }
  } else {
    for (const file of await markdownFiles(root, relative)) {
      try {
        const { raw, body, plainDate } = unpackMarkdown(await readFile(path.join(root, file), 'utf8'));
        await add(raw, file, undefined, body, plainDate);
      } catch (error) {
        issues.push(recordIssue(collection, { id: '', filePath: file }, [], (error as Error).message));
      }
    }
  }
  return { records, issues };
}

export async function readSource(root: string) {
  const entries = await Promise.all(collectionNames.map(async (name) =>
    [name, await readCollection(root, name)] as const,
  ));
  const records = Object.fromEntries(entries.map(([name, result]) => [name, result.records])) as SourceData;
  return { records, issues: entries.flatMap(([, result]) => result.issues) };
}
