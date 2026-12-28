import { z } from 'astro/zod';

export const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, digits, and single hyphens.');
const text = z.string().trim().min(1);
const order = z.number().int().nonnegative().optional();
const year = z.number().int().min(1000).max(9999);
const date = z.iso.date();
const eventDate = z.union([date, z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)], {
  error: 'Use a valid ISO calendar date (YYYY-MM-DD) or month (YYYY-MM).',
});
const url = z.url({ protocol: /^https?$/i }).regex(/^https?:\/\//i);
const links = z.array(z.strictObject({ label: text, url })).default([]);
const ids = z.array(id).default([]).superRefine((values, context) => {
  const seen = new Set<string>();
  values.forEach((value, index) => {
    if (seen.has(value)) {
      context.addIssue({ code: 'custom', path: [index], message: `Duplicate reference to "${value}".` });
    }
    seen.add(value);
  });
});
const image = z.strictObject({
  src: text,
  alt: text,
  caption: text.optional(),
  credit: text.optional(),
});
const photo = image.extend({ caption: text });

export const themeIcons = ['network', 'scan-search', 'workflow', 'layers', 'spark'] as const;

export const schemas = {
  projects: z.strictObject({
    id,
    title: text,
    published: z.boolean(),
    status: z.enum(['active', 'completed', 'archived']),
    themes: ids,
    order,
    image: image.optional(),
    links,
    funding: text.optional(),
  }),
  people: z.strictObject({
    id,
    name: text,
    role: text,
    published: z.boolean(),
    status: z.enum(['current', 'alumni']),
    joined: year.optional(),
    departed: year.optional(),
    degree: text.optional(),
    graduationYear: year.optional(),
    currentPosition: text.optional(),
    currentInstitution: text.optional(),
    image: image.optional(),
    projects: ids,
    links,
    order,
  }).superRefine((person, context) => {
    if (person.departed === undefined) return;
    if (person.status !== 'alumni') {
      context.addIssue({ code: 'custom', path: ['departed'], message: 'A departure year is only valid for alumni.' });
    }
    if (person.joined !== undefined && person.departed < person.joined) {
      context.addIssue({ code: 'custom', path: ['departed'], message: 'Departure year precedes joining year.' });
    }
  }),
  publications: z.strictObject({
    id,
    type: z.enum([
      'journal-article', 'conference-proceeding', 'preprint', 'conference-abstract',
      'poster', 'presentation', 'software-release', 'other',
    ]),
    title: text,
    published: z.boolean(),
    authors: z.array(text).min(1),
    year,
    date: date.optional(),
    venue: text.optional(),
    citationDetails: text.optional(),
    doi: text.regex(/^10\.\d{4,9}\/\S+$/i, 'Use a bare DOI, such as 10.1234/example.').optional(),
    pmid: z.string().regex(/^\d+$/).optional(),
    url: url.optional(),
    links,
    projects: ids,
    relatedOutputs: ids,
  }).superRefine((output, context) => {
    if (output.date && Number(output.date.slice(0, 4)) !== output.year) {
      context.addIssue({ code: 'custom', path: ['date'], message: 'Date and publication year disagree.' });
    }
    if (output.published && output.projects.length === 0) {
      context.addIssue({ code: 'custom', path: ['projects'], message: 'A published output requires a project association.' });
    }
    const self = output.relatedOutputs.indexOf(output.id);
    if (self !== -1) {
      context.addIssue({ code: 'custom', path: ['relatedOutputs', self], message: 'An output cannot reference itself.' });
    }
  }),
  news: z.strictObject({
    id,
    title: text,
    published: z.boolean(),
    date: eventDate,
    category: z.enum(['publication', 'conference', 'award', 'funding', 'personnel', 'graduation', 'software', 'lab-event', 'other']),
    summary: text.optional(),
    showOnHome: z.boolean().default(true),
    showInNews: z.boolean().default(true),
    showInGallery: z.boolean().default(false),
    projects: ids,
    people: ids,
    outputs: ids,
    photos: z.array(photo).default([]),
    links,
  }).refine((event) => !event.showInGallery || event.photos.length > 0, {
    path: ['photos'],
    message: 'Gallery events require at least one photo.',
  }),
  themes: z.strictObject({
    id,
    title: text,
    description: text,
    published: z.boolean(),
    showOnHome: z.boolean().default(true),
    order,
    icon: z.enum(themeIcons).optional(),
  }),
  pages: z.strictObject({
    id, title: text, description: text, intro: text.optional(), image: image.optional(),
  }),
  site: z.strictObject({
    name: text,
    tagline: text,
    affiliation: text,
    siteUrl: z.url({ protocol: /^https$/ }).regex(/^https:\/\/[^/?#]+\/$/, 'Use a root HTTPS URL with a trailing slash.'),
    personalSiteUrl: url,
    contactEmail: z.email().optional(),
    links,
    piId: id.optional(),
    homeNewsLimit: z.number().int().nonnegative().default(6),
  }),
};

export type CollectionName = keyof typeof schemas;
export type Content<K extends CollectionName> = z.output<(typeof schemas)[K]>;
export type ContentImage = z.output<typeof image>;
