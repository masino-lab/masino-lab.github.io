import assert from 'node:assert/strict';
import { copyFile, readFile, rename, symlink, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fixtureWorkspace } from '../scripts/fixture-workspace.mjs';
import { displayEventDate } from '../src/lib/dates.ts';
import { checkReferences, resolveContent } from '../src/lib/resolve.ts';
import { schemas } from '../src/lib/schemas.ts';
import { readCollection, readSource } from '../src/lib/source.ts';
import { validateSource } from '../src/lib/validate.ts';

const liveDay = '2026-01-01';

test('valid editor data resolves once into project, person, output, news and gallery views', async (t) => {
  const { directory, dispose } = await fixtureWorkspace();
  t.after(dispose);
  assert.deepEqual(await validateSource(directory, liveDay), []);
  const { records } = await readSource(directory);
  const model = resolveContent(records);
  assert.equal(model.pi?.id, 'fixture-elena');
  assert.ok(!model.current.some(({ id }) => id === model.pi?.id));
  const first = model.projects[0];
  assert.equal(first.id, 'fixture-structured');
  assert.ok(first.people.some((person) => person.id === 'fixture-riley' && person.data.status === 'alumni'));
  assert.equal(first.themes.length, 2);
  assert.equal(first.outputs[0].related.length, 1);
  assert.deepEqual(first.news.map((record) => record.id), ['fixture-workshop']);
  assert.equal(model.current.find((person) => person.id === 'fixture-noah')?.projects.length, 1);
  assert.equal(records.publications.filter((output) => output.id === 'fixture-evidence-output').length, 1);
  assert.equal(model.projects.filter((project) => project.outputs.some((output) => output.id === 'fixture-evidence-output')).length, 2);
  const workshop = model.news.find((event) => event.id === 'fixture-workshop')!;
  assert.deepEqual(workshop.outputs.map((output) => output.id), ['fixture-evidence-output']);
  assert.deepEqual(workshop.people.map((person) => person.id), ['fixture-elena']);
  assert.deepEqual(workshop.projects.map((project) => project.id), ['fixture-structured']);
  assert.doesNotMatch(JSON.stringify([model.projects.map(({ outputs }) => outputs), model.homeThemes, workshop.outputs]), /SENTINEL/);
});

test('independent event flags, homepage ordering, chronological fallback and a zero limit', async (t) => {
  const { directory, dispose } = await fixtureWorkspace();
  t.after(dispose);
  const { records } = await readSource(directory);
  const first = resolveContent(records);
  assert.deepEqual(first.homeNews.map((event) => event.id), [
    'fixture-workshop', 'fixture-release', 'fixture-seminar', 'fixture-award', 'fixture-preprint', 'fixture-archive-close',
  ]);
  const seminar = first.homeNews.find((event) => event.id === 'fixture-seminar')!;
  assert.equal(seminar.href, undefined);
  assert.equal(seminar.thumbnail, undefined);
  assert.ok(first.homeNews[0].thumbnail);
  assert.deepEqual(first.gallery.map((event) => event.id), ['fixture-workshop', 'fixture-gallery-only']);

  const sample = records.news.find((event) => event.id === 'fixture-workshop')!;
  for (const published of [false, true]) {
    for (const flags of [0, 1, 2, 3, 4, 5, 6, 7]) {
      sample.data.published = published;
      sample.data.showOnHome = Boolean(flags & 1);
      sample.data.showInNews = Boolean(flags & 2);
      sample.data.showInGallery = Boolean(flags & 4);
      const views = resolveContent(records);
      assert.equal(views.homeNews.some((event) => event.id === sample.id), published && sample.data.showOnHome);
      assert.equal(views.news.some((event) => event.id === sample.id), published && sample.data.showInNews);
      assert.equal(views.gallery.some((event) => event.id === sample.id), published && sample.data.showInGallery);
      assert.equal(views.projects[0].news.some((event) => event.id === sample.id), published && sample.data.showInNews);
      if (published && flags === 5) assert.equal(views.homeNews[0].href, '/gallery/#event-fixture-workshop');
    }
  }
  sample.data.showOnHome = false;
  assert.ok(resolveContent(records).homeNews.some((event) => event.id === 'fixture-fall'));
  records.site[0].data.homeNewsLimit = 0;
  assert.deepEqual(resolveContent(records).homeNews, []);
});

test('event dates retain month or day precision and sort consistently across views', async (t) => {
  const { directory, dispose } = await fixtureWorkspace();
  t.after(dispose);
  const { records } = await readSource(directory);
  const workshop = records.news.find(({ id }) => id === 'fixture-workshop')!;
  const chronology = [
    ['month-z', '2025-11'],
    ['earlier-month', '2025-10-31'],
    ['day-z', '2025-11-19'],
    ['month-a', '2025-11'],
    ['day-a', '2025-11-19'],
    ['first-day', '2025-11-01'],
    ['later-month', '2025-12'],
  ];
  for (const [id, date] of chronology) {
    records.news.push({ ...workshop, id, data: { ...workshop.data, id, date } });
  }
  const model = resolveContent(records);
  const sampleIds = new Set(chronology.map(([id]) => id));
  const expected = ['later-month', 'day-a', 'day-z', 'first-day', 'month-a', 'month-z', 'earlier-month'];
  for (const view of [model.news, model.gallery, model.projects[0].news]) {
    assert.deepEqual(view.map(({ id }) => id).filter((id) => sampleIds.has(id)), expected);
  }
  assert.deepEqual(model.homeNews.map(({ id }) => id), [
    'later-month', 'day-a', 'day-z', 'fixture-workshop', 'fixture-release', 'fixture-seminar',
  ]);
  assert.equal(displayEventDate('2025-11'), 'November 2025');
  assert.equal(displayEventDate('2025-11-01'), 'November 1, 2025');
  assert.equal(schemas.publications.safeParse({ ...records.publications[0].data, date: '2025-11' }).success, false);
});

test('strict event date validation and future warnings respect the supplied precision', async (t) => {
  const { directory, dispose } = await fixtureWorkspace();
  t.after(dispose);
  const eventPath = 'src/content/news/fixture-workshop.md';
  const eventFile = path.join(directory, eventPath);
  const original = await readFile(eventFile, 'utf8');

  for (const [value, severity] of [
    ['"2026-02"', undefined],
    ['"2026-02-15"', undefined],
    ['"2024-02-29"', undefined],
    ['"2026-02-16"', 'warning'],
    ['"2026-03"', 'warning'],
    ['"2026-00"', 'error'],
    ['"2026-13"', 'error'],
    ['"2026-02-29"', 'error'],
    ['"2026-02-30"', 'error'],
    ['"2026-02-00"', 'error'],
    ['"2026-2"', 'error'],
    ['"2026-02-1"', 'error'],
    ['"02/15/2026"', 'error'],
    ['"2026"', 'error'],
    ['2026-02', 'error'],
    ['2026-02-15', 'error'],
  ] as const) {
    await writeFile(eventFile, original.replace('"2025-11-18"', value));
    const issues = await validateSource(directory, '2026-02-15');
    assert.deepEqual(issues.map(({ field, id, path, severity }) => ({ field, id, path, severity })),
      severity ? [{ field: 'date', id: 'fixture-workshop', path: eventPath, severity }] : [], value);
  }
});

test('renaming source and changing titles preserve IDs, while duplicates fail before loading', async (t) => {
  const { directory, dispose } = await fixtureWorkspace();
  t.after(dispose);
  const from = path.join(directory, 'src/content/projects/fixture-decisions.md');
  const to = path.join(directory, 'src/content/projects/renamed.md');
  const markdown = (await readFile(from, 'utf8')).replace('Decision policies under uncertainty', 'Changed title');
  await writeFile(from, markdown);
  await rename(from, to);
  assert.deepEqual(await validateSource(directory, liveDay), []);
  let { records } = await readSource(directory);
  assert.equal(resolveContent(records).current.find((person) => person.id === 'fixture-noah')?.projects[0].data.title, 'Changed title');
  await writeFile(from, markdown.replace('Changed title', 'Other title'));
  const issues = (await readCollection(directory, 'projects')).issues;
  assert.equal(issues.length, 1);
  assert.equal(issues[0].field, 'id');
  assert.match(issues[0].message, /Duplicate ID "fixture-decisions"/);
  await unlink(from);
  await unlink(to);
  ({ records } = await readSource(directory));
  const warning = checkReferences(records, 'warning').find((issue) => issue.id === 'fixture-noah')!;
  assert.equal(warning.severity, 'warning');
  assert.equal(warning.field, 'projects[0]');
  assert.match(warning.message, /fixture-decisions/);
  assert.equal(resolveContent(records).current.find((person) => person.id === 'fixture-noah')?.projects.length, 0);
  assert.ok((await validateSource(directory, liveDay)).some(({ severity, message }) => severity === 'error' && message.includes('fixture-decisions')));
  await writeFile(to, markdown);
  assert.deepEqual(await validateSource(directory, liveDay), []);
  ({ records } = await readSource(directory));
  records.people = records.people.filter(({ id }) => id !== 'fixture-elena');
  records.themes = records.themes.filter(({ id }) => id !== 'fixture-evidence');
  records.publications = records.publications.filter(({ id }) => id !== 'fixture-evidence-output');
  const missing = checkReferences(records, 'warning');
  assert.ok(missing.some((issue) => issue.field === 'piId' && issue.message.includes('fixture-elena')));
  assert.ok(missing.some((issue) => issue.field === 'people[0]' && issue.message.includes('fixture-elena')));
  assert.ok(missing.some((issue) => issue.field === 'themes[0]' && issue.message.includes('fixture-evidence')));
  assert.ok(missing.some((issue) => issue.field === 'outputs[0]' && issue.message.includes('fixture-evidence-output')));
  const resolved = resolveContent(records);
  assert.equal(resolved.pi, undefined);
  assert.equal(resolved.news.find(({ id }) => id === 'fixture-workshop')?.outputs.length, 0);
});

test('lifecycle changes preserve relationships and missing optional fields are valid', async (t) => {
  const { directory, dispose } = await fixtureWorkspace();
  t.after(dispose);
  const { records } = await readSource(directory);
  const elena = records.people.find((person) => person.id === 'fixture-elena')!;
  const maya = records.people.find((person) => person.id === 'fixture-maya')!;
  const project = records.projects.find((project) => project.id === 'fixture-structured')!;
  maya.data.status = 'alumni';
  project.data.status = 'completed';
  assert.equal(resolveContent(records).alumni.find((person) => person.id === maya.id)?.projects[0].id, project.id);
  assert.equal(resolveContent(records).projects.find(({ id }) => id === project.id)?.people.find(({ id }) => id === maya.id)?.data.status, 'alumni');
  project.data.status = 'archived';
  assert.ok(resolveContent(records).projects.some(({ id }) => id === project.id));
  project.data.published = false;
  assert.ok(!resolveContent(records).alumni.find(({ id }) => id === maya.id)?.projects.some(({ id }) => id === project.id));
  assert.equal(checkReferences(records, 'error').length, 0);
  elena.data.status = 'alumni';
  assert.equal(resolveContent(records).pi, undefined);
  assert.match(checkReferences(records, 'error')[0].message, /must be current/);
});

test('alumni sort by graduation year, then explicit order, case-insensitive name and ID', async (t) => {
  const { directory, dispose } = await fixtureWorkspace();
  t.after(dispose);
  const { records } = await readSource(directory);
  const riley = records.people.find(({ id }) => id === 'fixture-riley')!;
  riley.data.departed = 2025;
  riley.data.order = 0;

  for (const [id, name, graduationYear, order] of [
    ['alumni-z', 'Alpha', 2024, undefined],
    ['alumni-a', 'alpha', 2024, undefined],
    ['alumni-b', 'Beta', 2024, undefined],
    ['alumni-ordered', 'Zeta', 2024, 10],
    ['alumni-new', 'Gamma', 2025, undefined],
    ['alumni-old', 'Delta', 2022, 0],
  ] as const) {
    records.people.push({ ...riley, id, data: { ...riley.data, id, name, graduationYear, order } });
  }
  const sortedIds = () => resolveContent(records).alumni.map(({ id }) => id);
  assert.deepEqual(sortedIds(), ['alumni-new', 'alumni-ordered', 'alumni-a', 'alumni-z', 'alumni-b', 'alumni-old', riley.id]);
  riley.data.graduationYear = 2024;
  assert.equal(sortedIds()[1], riley.id);
});

test('degree and graduation year validate independently as optional people fields', async (t) => {
  const { directory, dispose } = await fixtureWorkspace();
  t.after(dispose);
  const file = 'src/content/people/fixture-riley.md';
  const personFile = path.join(directory, file);
  const source = await readFile(personFile, 'utf8');
  for (const field of ['degree: "  Example degree  "', 'graduationYear: 2026']) {
    await writeFile(personFile, source.replace('status: ', `${field}\nstatus: `));
    const { records, issues } = await readCollection(directory, 'people');
    assert.deepEqual(issues, []);
    const data = records.find(({ id }) => id === 'fixture-riley')?.data;
    assert.equal(data?.degree, field.startsWith('degree') ? 'Example degree' : undefined);
    assert.equal(data?.graduationYear, field.startsWith('graduationYear') ? 2026 : undefined);
  }

  for (const value of ['"2026"', '26', '2026.5']) {
    await writeFile(personFile, source.replace('status: ', `degree: "  "\ngraduationYear: ${value}\nstatus: `));
    const { issues } = await readCollection(directory, 'people');
    assert.deepEqual(issues.map(({ field, id, path, severity }) => ({ field, id, path, severity })), [
      { field: 'degree', id: 'fixture-riley', path: file, severity: 'error' },
      { field: 'graduationYear', id: 'fixture-riley', path: file, severity: 'error' },
    ]);
  }
});

test('strict errors identify the source, fields and JSON rows, including unpublished inputs', async (t) => {
  const { directory, dispose } = await fixtureWorkspace();
  t.after(dispose);
  const eventFile = path.join(directory, 'src/content/news/sentinel-hidden-event.md');
  const news = (await readFile(eventFile, 'utf8')).replace('"2025-11-24"', '"2025-02-30"').replace(/photos: .+/, 'photos: []\nextra: true');
  await writeFile(eventFile, news);

  const personFile = path.join(directory, 'src/content/people/fixture-noah.md');
  await writeFile(personFile, (await readFile(personFile, 'utf8')).replace('projects: ', 'image: {"src":"../../assets/people/missing.png","alt":"Example portrait"}\nprojects: '));
  const outputs = path.join(directory, 'src/data/publications.json');
  const items = JSON.parse(await readFile(outputs, 'utf8'));
  items[0].doi = '10.1234/EXAMPLE';
  items[1].doi = '10.1234/example';
  items[0].pmid = '0123';
  items[1].pmid = '123';
  items[2].relatedOutputs = ['missing-output'];
  delete items[2].projects;
  await writeFile(outputs, JSON.stringify(items));

  const issues = await validateSource(directory, liveDay);
  assert.ok(issues.some((issue) => issue.id === 'sentinel-hidden-event' && issue.field === 'date'));
  assert.ok(issues.some((issue) => issue.field === 'extra'));
  assert.ok(issues.some((issue) => issue.field === 'image.src' && issue.message.includes('does not exist')));
  assert.ok(issues.some((issue) => issue.field === '[1].doi' && issue.message.includes('Duplicate DOI')));
  assert.ok(issues.some((issue) => issue.field === '[1].pmid' && issue.message.includes('Duplicate PMID')));
  assert.ok(issues.some((issue) => issue.field === '[2].relatedOutputs[0]' && issue.message.includes('missing-output')));
  assert.ok(!issues.some((issue) => issue.field === '[2].projects'));
  const event = await readFile(eventFile, 'utf8');
  await writeFile(eventFile, event.replace('2025-02-30', '2025-02-28').replace('\nextra: true', ''));
  assert.ok((await validateSource(directory, liveDay)).some((issue) => issue.id === 'sentinel-hidden-event' && issue.field === 'photos'));
  for (const issue of issues) assert.equal(issue.severity, 'error');
});

test('homepage illustration references follow the shared image rules', async (t) => {
  const { directory, dispose } = await fixtureWorkspace({ populated: false });
  t.after(dispose);
  const file = 'src/content/pages/home.md';
  const home = path.join(directory, file);
  const markdown = await readFile(home, 'utf8');
  const outside = path.join(directory, 'outside-hero.webp');
  await copyFile(path.join(directory, 'src/assets/hero/masino-lab-hero.webp'), outside);
  await symlink(outside, path.join(directory, 'src/assets/hero/escaped.webp'));
  for (const { src, diagnostic } of [
    { src: '../../assets/hero/missing.webp', diagnostic: /does not exist/ },
    { src: '../../../masino-lab-phase3/reference/approved-hero.png', diagnostic: /inside src\/assets/ },
    { src: '../../assets/hero/escaped.webp', diagnostic: /outside the permitted asset directory/ },
  ]) {
    await writeFile(home, markdown.replace('../../assets/hero/masino-lab-hero.webp', src));
    const [issue] = await validateSource(directory, liveDay);
    assert.equal(issue.path, file);
    assert.equal(issue.id, 'home');
    assert.equal(issue.field, 'image.src');
    assert.equal(issue.severity, 'error');
    assert.match(issue.message, diagnostic);
  }
});
