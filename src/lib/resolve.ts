import type { CollectionName, Content } from './schemas.ts';
import { recordIssue, type Issue, type RecordSource, type SourceData } from './source.ts';

export interface RecordView<K extends CollectionName> {
  id: string;
  data: Content<K>;
  filePath?: string;
  body?: string;
}

export type ContentData = { [K in CollectionName]: RecordView<K>[] };

function index<T extends { id: string }>(records: readonly T[]) {
  return new Map(records.map((record) => [record.id, record]));
}

export function checkReferences(records: SourceData, severity: Issue['severity']) {
  const issues: Issue[] = [];
  const projects = index(records.projects);
  const people = index(records.people);
  const publications = index(records.publications);
  const themes = index(records.themes);

  function verify(
    collection: CollectionName, source: RecordSource<CollectionName>,
    field: string, values: string[], targets: ReadonlyMap<string, unknown>, target: string,
  ) {
    values.forEach((id, offset) => {
      if (targets.has(id)) return;
      const consequence = severity === 'warning' ? ' Relationship omitted in preview.' : ' Restore the target or correct the reference.';
      issues.push(recordIssue(collection, source, [field, offset], `No matching ${target} "${id}".${consequence}`, severity));
    });
  }

  for (const project of records.projects) verify('projects', project, 'themes', project.data.themes, themes, 'theme');
  for (const person of records.people) verify('people', person, 'projects', person.data.projects, projects, 'project');
  for (const output of records.publications) {
    verify('publications', output, 'projects', output.data.projects, projects, 'project');
    verify('publications', output, 'relatedOutputs', output.data.relatedOutputs, publications, 'output');
  }
  for (const event of records.news) {
    verify('news', event, 'projects', event.data.projects, projects, 'project');
    verify('news', event, 'people', event.data.people, people, 'person');
    verify('news', event, 'outputs', event.data.outputs, publications, 'output');
  }
  for (const site of records.site) {
    if (!site.data.piId) continue;
    const pi = people.get(site.data.piId);
    if (!pi) {
      issues.push(recordIssue('site', site, ['piId'], `No matching person "${site.data.piId}".`, severity));
    } else if (pi.data.status !== 'current') {
      issues.push(recordIssue('site', site, ['piId'], `Person "${pi.id}" must be current to serve as the PI.`));
    }
  }
  return issues;
}

const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const compareText = (a: string, b: string) => compare(a.toLowerCase(), b.toLowerCase());
function compareOrder(a?: number, b?: number) {
  if (a === undefined) return b === undefined ? 0 : 1;
  if (b === undefined) return -1;
  return a - b;
}
const projectStatuses = ['active', 'completed', 'archived'] as const;

export function compareProjectOrder(a: RecordView<'projects'>, b: RecordView<'projects'>) {
  return compareOrder(a.data.order, b.data.order) || compareText(a.data.title, b.data.title) || compare(a.id, b.id);
}

function comparePersonOrder(a: RecordView<'people'>, b: RecordView<'people'>) {
  return compareOrder(a.data.order, b.data.order) || compareText(a.data.name, b.data.name) || compare(a.id, b.id);
}

function publicRecords<T extends { data: { published: boolean } }>(records: T[]) {
  return records.filter((record) => record.data.published);
}

function linked<T>(ids: string[], eligible: ReadonlyMap<string, T>) {
  return ids.flatMap((id) => {
    const record = eligible.get(id);
    return record ? [record] : [];
  });
}

function groupByProject<T extends { data: { projects: string[] } }>(records: T[]) {
  const groups = new Map<string, T[]>();
  for (const record of records) {
    for (const id of record.data.projects) {
      const group = groups.get(id) ?? [];
      group.push(record);
      groups.set(id, group);
    }
  }
  return groups;
}

export const projectHref = (id: string) => `/research/#project-${id}`;
export const personHref = (id: string) => `/people/#person-${id}`;
export const newsHref = (id: string) => `/news/#news-${id}`;
export const galleryHref = (id: string) => `/gallery/#event-${id}`;
const citationHref = (projectId: string, outputId: string) => `/research/#project-${projectId}--output-${outputId}`;

export const outputLabels: Record<Content<'publications'>['type'], string> = {
  'journal-article': 'Journal article',
  'conference-proceeding': 'Conference proceeding',
  preprint: 'Preprint',
  'conference-abstract': 'Conference abstract',
  poster: 'Poster',
  presentation: 'Presentation',
  'software-release': 'Software release',
  other: 'Other output',
};

export const categoryLabels: Record<Content<'news'>['category'], string> = {
  publication: 'Publication', conference: 'Conference', award: 'Award', funding: 'Funding',
  personnel: 'Personnel', graduation: 'Graduation', software: 'Software', 'lab-event': 'Lab event', other: 'Other',
};

export const doiUrl = (doi: string) => `https://doi.org/${doi.split('/').map(encodeURIComponent).join('/')}`;
export const pubMedUrl = (pmid: string) => `https://pubmed.ncbi.nlm.nih.gov/${pmid}/`;

export function citationUrl(data: Content<'publications'>) {
  if (data.url) return data.url;
  if (data.doi) return doiUrl(data.doi);
  if (data.pmid) return pubMedUrl(data.pmid);
}

export function resolveContent(records: ContentData) {
  const site = records.site[0].data;
  const pages = index(records.pages);
  const projects = publicRecords(records.projects).sort((a, b) =>
    projectStatuses.indexOf(a.data.status) - projectStatuses.indexOf(b.data.status) ||
    compareProjectOrder(a, b),
  );
  const people = publicRecords(records.people).sort(comparePersonOrder);
  const themes = publicRecords(records.themes).sort((a, b) =>
    compareOrder(a.data.order, b.data.order) || compareText(a.data.title, b.data.title) || compare(a.id, b.id),
  );

  const projectIndex = index(projects);
  const peopleIndex = index(people);
  const themeIndex = index(themes);
  const person = site.piId ? peopleIndex.get(site.piId) : undefined;
  const pi = person?.data.status === 'current' ? person : undefined;

  const outputs = publicRecords(records.publications)
    .filter((output) => output.data.projects.some((id) => projectIndex.has(id)))
    .sort((a, b) => b.data.year - a.data.year ||
      compare(b.data.date ?? '', a.data.date ?? '') || compareText(a.data.title, b.data.title) || compare(a.id, b.id));
  const outputViews = outputs.map((output) => {
    const firstProject = output.data.projects.find((id) => projectIndex.has(id))!;
    return { ...output, href: citationUrl(output.data) ?? citationHref(firstProject, output.id) };
  });
  const outputIndex = index(outputViews);

  // Descending ISO strings put month-only dates after exact dates in the same month.
  const events = publicRecords(records.news).sort((a, b) => compare(b.data.date, a.data.date) || compare(a.id, b.id));
  const news = events.filter((event) => event.data.showInNews);
  const gallery = events.filter((event) => event.data.showInGallery);
  const peopleByProject = groupByProject(people);
  const outputsByProject = groupByProject(outputViews);
  const newsByProject = groupByProject(news);

  const personView = (record: RecordView<'people'>) => ({ ...record, projects: linked(record.data.projects, projectIndex) });
  const newsThumbnail = ({ data }: RecordView<'news'>) => data.showInGallery ? data.photos[0] : undefined;
  const newsView = (event: RecordView<'news'>) => ({
    ...event,
    thumbnail: newsThumbnail(event),
    projects: linked(event.data.projects, projectIndex),
    people: linked(event.data.people, peopleIndex),
    outputs: linked(event.data.outputs, outputIndex),
  });

  return {
    site,
    home: pages.get('home'),
    biomedical: pages.get('biomedical-science'),
    collaboration: pages.get('collaboration'),
    research: pages.get('research'),
    researchCollaboration: pages.get('research-collaboration'),
    peoplePage: pages.get('people'),
    newsPage: pages.get('news'),
    galleryPage: pages.get('gallery'),
    homeThemes: themes.filter((theme) => theme.data.showOnHome),
    pi: pi && personView(pi),
    current: people.filter((person) => person.data.status === 'current' && person.id !== pi?.id).map(personView),
    alumni: people.filter((person) => person.data.status === 'alumni')
      .sort((a, b) => (b.data.graduationYear ?? 0) - (a.data.graduationYear ?? 0) || comparePersonOrder(a, b))
      .map(personView),
    projects: projects.map((project) => ({
      ...project,
      themes: linked(project.data.themes, themeIndex),
      people: peopleByProject.get(project.id) ?? [],
      outputs: (outputsByProject.get(project.id) ?? []).map((output) => ({
        ...output,
        anchor: citationHref(project.id, output.id).split('#')[1],
        related: linked(output.data.relatedOutputs, outputIndex),
      })),
      news: newsByProject.get(project.id) ?? [],
    })),
    homeNews: events.filter((event) => event.data.showOnHome).slice(0, site.homeNewsLimit).map((event) => ({
      ...event,
      href: event.data.showInNews ? newsHref(event.id)
        : event.data.showInGallery ? galleryHref(event.id) : event.data.links[0]?.url,
      thumbnail: newsThumbnail(event),
    })),
    news: news.map(newsView),
    gallery,
  };
}

export type LabContent = ReturnType<typeof resolveContent>;
