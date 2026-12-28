import { readSource, recordIssue, type Issue } from './source.ts';
import { checkReferences } from './resolve.ts';

function normalized(value: string) {
  return value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

export async function validateSource(root: string, today = new Date().toISOString().slice(0, 10)): Promise<Issue[]> {
  const { records, issues } = await readSource(root);
  issues.push(...checkReferences(records, 'error'));
  const identifiers = new Map<string, string>();
  const possibleDuplicates = new Map<string, string>();

  for (const output of records.publications) {
    const { doi, pmid, title, year, authors } = output.data;
    for (const [field, value] of [['doi', doi?.toLowerCase()], ['pmid', pmid?.replace(/^0+(?=\d)/, '')]] as const) {
      if (!value) continue;
      const key = `${field}:${value}`;
      const known = identifiers.get(key);
      if (known) {
        issues.push(recordIssue('publications', output, [field], `Duplicate ${field.toUpperCase()} also used by "${known}".`));
      } else {
        identifiers.set(key, output.id);
      }
    }
    if (!doi && !pmid) {
      const signature = `${year}:${normalized(title)}:${normalized(authors[0])}`;
      const known = possibleDuplicates.get(signature);
      if (known) {
        issues.push(recordIssue('publications', output, ['title'], `Possible duplicate of "${known}". Review manually.`, 'warning'));
      } else {
        possibleDuplicates.set(signature, output.id);
      }
    }
  }

  for (const event of records.news) {
    if (event.data.date > today.slice(0, event.data.date.length)) {
      issues.push(recordIssue('news', event, ['date'], 'Date is in the future. Review editorial chronology.', 'warning'));
    }
  }
  return issues;
}
