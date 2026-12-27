import { defineCollection } from 'astro:content';
import { localLoader } from './lib/loader.ts';
import { schemas } from './lib/schemas.ts';

export const collections = {
  pages: defineCollection({ loader: localLoader('pages'), schema: schemas.pages }),
  projects: defineCollection({ loader: localLoader('projects'), schema: schemas.projects }),
  people: defineCollection({ loader: localLoader('people'), schema: schemas.people }),
  news: defineCollection({ loader: localLoader('news'), schema: schemas.news }),
  publications: defineCollection({ loader: localLoader('publications'), schema: schemas.publications }),
  themes: defineCollection({ loader: localLoader('themes'), schema: schemas.themes }),
  site: defineCollection({ loader: localLoader('site'), schema: schemas.site }),
};
