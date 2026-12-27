import { getCollection } from 'astro:content';
import { checkReferences, resolveContent } from './resolve.ts';
import { formatIssue, readSource } from './source.ts';

let lastWarnings = '';

export async function getLabContent() {
  const [site, pages, projects, people, news, publications, themes] = await Promise.all([
    getCollection('site'), getCollection('pages'), getCollection('projects'), getCollection('people'),
    getCollection('news'), getCollection('publications'), getCollection('themes'),
  ]);

  if (import.meta.env.DEV) {
    const { records } = await readSource(process.cwd());
    const warnings = checkReferences(records, 'warning').map(formatIssue).join('\n');
    if (warnings && warnings !== lastWarnings) console.warn(warnings);
    lastWarnings = warnings;
  }

  return resolveContent({ site, pages, projects, people, news, publications, themes });
}

const dateFormat = new Intl.DateTimeFormat('en', { dateStyle: 'long', timeZone: 'UTC' });

export function displayDate(date: string) {
  return dateFormat.format(new Date(`${date}T00:00:00Z`));
}
