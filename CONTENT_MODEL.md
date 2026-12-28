# Masino Lab website — Content model

**Status:** Owner-approved content contract for the Astro redesign.  
**Objective:** Maintain content once, generate multiple related static views, tolerate missing optional information, detect inconsistencies before release.

## 1. Editor-facing structure

| Location | Format | Purpose |
| --- | --- | --- |
| `src/content/pages/` | Markdown + YAML front matter | Homepage and other editable page narrative |
| `src/content/projects/` | One Markdown file per project | Project descriptions and metadata |
| `src/content/people/` | One Markdown file per person | PI, current members, alumni and project associations |
| `src/content/news/` | One Markdown file per news/event item | Homepage feed, news archive and gallery |
| `src/data/publications.json` | JSON array | Publications, preprints, conference outputs and related scholarly resources |
| `src/data/research-themes.json` | JSON array | Stable theme IDs, titles, short descriptions, homepage ordering |
| `src/data/site.json` | JSON object | Shared site identity, links, PI selection, homepage feed size |
| `src/assets/{people,projects,gallery}/` | Local image files | Approved photographs and figures |

Use plain Markdown with YAML front matter. No MDX, embedded scripts, executable markup or HTML required for routine editing. Narrative belongs in Markdown bodies; structured metadata belongs in front matter or JSON. Use UTF-8. Examples below are synthetic illustrations, not approved public content.

## 2. General conventions

### Stable identity

Every project, person, event, theme and output has an explicit canonical `id`, unique within its collection. IDs use lowercase ASCII letters, digits and single hyphen-separated segments (`^[a-z0-9]+(?:-[a-z0-9]+)*$`). Filenames should normally match the ID, but the canonical ID is the data field, not a title or mutable path. Do not reuse an ID for a different entity. A title or file rename must not change ID, relationships or anchors. Changing an ID is a deliberate migration: update references and consider old public anchors.

Map explicit IDs to the Astro content layer consistently, for example with the supported `glob()` custom ID mechanism or a tested equivalent. Detect duplicate canonical IDs on source files before the loader can merge/overwrite entries. Do not depend on default filename-derived IDs. Validate JSON records before loader ingestion as needed.

### Common field types

- `id`: required stable identifier as above.
- `published`: required explicit Boolean for projects, people, news, themes and outputs. `false` suppresses public rendering everywhere; it does not imply secrecy. Require the field rather than accidentally publishing a record when an editor forgets it.
- Required text: nonempty trimmed string. Optional text may be omitted; avoid meaningless placeholder values. Optional lists default to empty arrays. Lists of reference IDs must not contain duplicates.
- `order`: optional nonnegative integer; lower values sort first, omitted values sort after specified values. Use stable ID as final tie-breaker.
- `date`: quoted ISO `YYYY-MM-DD` calendar date. News and gallery records also accept `YYYY-MM` when only the month is known. Validate actual calendar validity and sort/display without local-time shifts. Dates describe editorial chronology.
- `year`: integer four-digit calendar year; use for joined/departed/year fields where appropriate. Do not invent missing dates. Departure year cannot precede joining year if both provided.
- `links`: optional list of objects `{label, url}`. Label is required descriptive text; URLs are absolute HTTPS or HTTP; do not use unsafe schemes. Contact email is a separate site field. Prefer HTTPS. Multiple sources of identical links may be deduplicated in display.
- `image` object: `{src, alt, caption?, credit?}`. `src` is a local path relative to the source Markdown record, typically `../../assets/...`; `alt` is meaningful text required for these content images. `caption` and `credit` are optional except gallery captions (required). For gallery photos also support an optional `credit`. Resolve only within the approved source asset directory; reject missing assets and paths escaping the permitted root. No remote image fetch in production. Use Astro asset processing for local raster images; preserve scientific SVGs appropriately. Source paths are not public URLs.
- `published: false` content remains in source control and may be readable in a public repository; deletion does not erase history. Never commit restricted data, confidential findings, or private imagery. Source image optimization/exclusion is not a security boundary.

Use schemas that catch unknown/misspelled metadata keys, incorrect types, missing required fields and unsupported enum values; diagnostics should include source path and field. Do not require optional information merely to fill a template.

## 3. Project records

**Location:** `src/content/projects/<id>.md`

| Field | Type / requirement | Meaning |
| --- | --- | --- |
| `id` | ID, required | Stable project key and anchor suffix |
| `title` | text, required | Editable public project title |
| `published` | boolean, required | Public visibility |
| `status` | enum, required | `active`, `completed`, `archived` |
| `themes` | theme ID array, default `[]` | Methodological and/or application themes |
| `order` | optional integer | Manual order within the displayed portfolio or archive |
| `image` | optional image object | Scientific figure or approved illustration |
| `links` | optional link array | Code, datasets, project resources, etc. |
| `funding` | optional text | Verified public acknowledgment |
| Markdown body | nonempty description, required | Brief scientific description, optional details |

Example:

```markdown
---
id: example-project
title: "Example knowledge-informed learning project"
published: false
status: active
themes:
  - knowledge-informed-ai
order: 10
image:
  src: "../../assets/projects/example-project.svg"
  alt: "Diagram of the proposed model architecture"
links:
  - label: "Research software"
    url: "https://example.org/software"
---

Illustrative project description. Replace with approved scientific copy.
```

Do not store `people`, `publications`, or `news` lists in project records; derive them by looking up the project ID in the corresponding collections. No separate project detail routes initially. Stable anchor: `/research/#project-<id>`.

### Lifecycle and ordering

- `active`: shown in the research portfolio with an Active label.
- `completed`: shown in the same portfolio with a Completed label.
- `archived`: historical research section; still public when `published: true`, with stable accessible anchor. Keep historical descriptions and outputs as appropriate.
- `published: false`: no public entry, anchor, label, backlink or metadata exposure regardless of status. Preserve the underlying references if desired.
- Order the combined active/completed portfolio and the archive separately by explicit order ascending, then title case-insensitive, then ID. The first two portfolio entries form the featured row on wide screens. Omit the archive when empty.

A project with zero people, outputs, themes, or images is valid. Retire or archive projects rather than deleting when their historical value warrants preservation.

## 4. People records

**Location:** `src/content/people/<id>.md`

| Field | Type / requirement | Meaning |
| --- | --- | --- |
| `id` | ID, required | Stable person key |
| `name` | text, required | Approved display name |
| `role` | text, required | Lab role (former role for alumni) |
| `published` | boolean, required | Public visibility |
| `status` | `current` or `alumni`, required | Membership lifecycle |
| `joined` | optional year | Start year |
| `departed` | optional year | Departure year (only for alumni) |
| `degree` | optional text | Approved degree, program and institution |
| `graduationYear` | optional year | Degree completion year, independent of lab departure |
| `currentPosition` | optional text | Known current position, generally alumni |
| `currentInstitution` | optional text | Known current institution, generally alumni |
| `image` | optional image object | Approved headshot |
| `projects` | project ID array, default `[]` | Canonical person-to-project associations |
| `links` | optional link array | Personal site, ORCID, GitHub, etc. |
| `order` | optional integer | Owner-selected current member order or alumni year tie-breaker |
| Markdown body | optional | Brief research biography |

Example:

```markdown
---
id: example-member
name: "Example Member"
role: "Doctoral Researcher"
published: false
status: current
joined: 2024
image:
  src: "../../assets/people/example-member.jpg"
  alt: "Portrait of Example Member"
projects:
  - example-project
---

Optional research biography.
```

A PI is designated by `site.json`'s optional `piId`, rather than a duplicate person record or role-name heuristic. If provided it must resolve to a current person. If the record is unpublished, omit the PI block, not expose it. Do not fabricate a PI record for initial fixture-only builds. The final populated site should contain the approved PI record.

### Membership changes

Change the existing record to `status: alumni` on departure. Add approved degree, graduation year, departure year, position and institution when known. Retain historical project associations unless correction is needed. Person-to-project links and reverse project membership update automatically. Label alumni as such in project views. Alumni entries are text-only even if a record retains an approved portrait. The PI and current members use a neutral fallback for missing portraits. Omit missing optional fields.

Show the PI in a separate first block. Order current members by explicit order, then case-insensitive display name and ID. Order alumni by graduation year descending with unknown years last. Use explicit order, then case-insensitive display name and ID for ties. Departure year does not affect alumni ordering. Stable anchor: `/people/#person-<id>`.

## 5. Scholarly outputs

**Location:** `src/data/publications.json` — single JSON array, one object per scholarly output. The owner may later approve a DOI/PubMed import helper; manual editing always works. No network calls required to build.

| Field | Type / requirement | Meaning |
| --- | --- | --- |
| `id` | ID, required | Stable output key |
| `type` | enum, required | `journal-article`, `conference-proceeding`, `preprint`, `conference-abstract`, `poster`, `presentation`, `software-release`, `other` |
| `title` | text, required | Verified output title |
| `published` | boolean, required | Website visibility, not peer-review status |
| `authors` | nonempty array of text, required | Verified authors in order (including group authors if applicable) |
| `year` | year, required | Publication/presentation year |
| `date` | optional calendar date | More specific publication/event date; consistent with `year` |
| `venue` | optional text | Journal, conference, repository, etc. |
| `citationDetails` | optional text | Volume, issue, pages, abstract number or other citation details |
| `doi` | optional text | Bare DOI, normalized for comparison; build DOI link from it |
| `pmid` | optional digit string | PubMed identifier |
| `url` | optional HTTP(S) URL | Primary article or abstract link when useful |
| `links` | optional link array | Open access, code, slides, poster, dataset, etc. |
| `projects` | project ID array, default `[]` | At least one valid association for a published output. Unpublished outputs may have none. |
| `relatedOutputs` | output ID array, default `[]` | Optional links to distinct versions/related outputs; no self-reference |

Example JSON (illustrative, not a real citation):

```json
[
  {
    "id": "example-output-2026",
    "type": "conference-abstract",
    "title": "Example research abstract",
    "published": false,
    "authors": ["Example Author"],
    "year": 2026,
    "venue": "Example Conference",
    "projects": ["example-project"]
  }
]
```

Render citations under associated public projects (never require a second project-local copy). A single output can appear under multiple projects. Group journal articles, proceedings and explicitly labeled preprints under Publications; conference abstracts, posters and presentations under Conference outputs; software/other under Research resources or Other outputs when appropriate. Sort each group newest year/date first with deterministic title/ID ties. Render available citation fields and identifiers; do not invent missing details or imply that a conference abstract or preprint is a peer-reviewed article. Related outputs may be shown as concise links only when public and meaningful; no separate publication routes required.

Reject duplicate IDs; report duplicate normalized DOI/PMID in distinct records as validation errors requiring reconciliation. Flag suspected duplicates without identifiers as warnings (manual review). Distinct preprint and final article may be separate records with different identifiers; optional `relatedOutputs` can connect them. A published output associated only with unpublished projects is not displayed; this is a legitimate filtered relationship. If deleting its final project, reassign the output, unpublish it and clear the old association, or delete it; do not leave a dangling ID. No DOI/PMID is required for conference posters/abstracts.

## 6. News and gallery records

**Location:** `src/content/news/<id>.md`

| Field | Type / requirement | Meaning |
| --- | --- | --- |
| `id` | ID, required | Stable event key |
| `title` | text, required | Announcement/event title |
| `published` | boolean, required | Global public visibility |
| `date` | quoted `YYYY-MM-DD` or `YYYY-MM`, required | Exact date or year-month at the precision known |
| `category` | enum, required | `publication`, `conference`, `award`, `funding`, `personnel`, `graduation`, `software`, `lab-event`, `other` |
| `summary` | optional text | Short homepage/archive teaser; use Markdown body when absent |
| `showOnHome` | boolean, default `true` | Homepage eligibility |
| `showInNews` | boolean, default `true` | News archive eligibility |
| `showInGallery` | boolean, default `false` | Gallery eligibility |
| `projects` | project ID array, default `[]` | Associated research projects |
| `people` | person ID array, default `[]` | Optional approved related members |
| `outputs` | output ID array, default `[]` | Optional linked scholarly outputs |
| `photos` | image object array, default `[]` | Approved event photos; `caption` required for each |
| `links` | optional link array | Event, article, poster, other links |
| Markdown body | optional | Full announcement or description |

For a published item shown in Home or News, provide `summary` or nonempty body. A gallery-only event may have just title/date/photos and captions. No separate gallery collection is required. A record with `showInGallery: true` must have at least one valid photo (even if currently unpublished; flip the flag off until photos are ready). A news item without photos is valid. Use image array order for event photo order.

Month-only dates display as “November 2026”. Sort events by year and month descending. Within a month, sort exact dates by day descending, followed by month-only dates. Use stable ID ascending for ties. Future-date warnings compare exact dates by day and month-only dates by year and month.

Example:

```markdown
---
id: example-conference-2026
title: "Example conference poster presentation"
published: false
date: "2026-11-15"
category: conference
summary: "A short, approved summary of the presentation."
showOnHome: true
showInNews: true
showInGallery: true
projects:
  - example-project
photos:
  - src: "../../assets/gallery/example-conference.jpg"
    alt: "A laboratory member presenting a research poster"
    caption: "Poster presentation at an example conference."
---

Optional longer announcement describing the research and presentation.
```

### Visibility semantics (normative)

All public views first require `published: true`. The three view flags are independent; neither `showOnHome` nor `showInGallery` implies `showInNews`.

| published | showOnHome | showInNews | showInGallery | Result |
| --- | --- | --- | --- | --- |
| true | true | true | true | Home eligibility, News, Gallery |
| true | false | true | true | News and Gallery only |
| true | false | true | false | News only |
| true | true | false | false | Home only, if among the newest eligible items |
| true | false | false | true | Gallery only |
| true | true | false | true | Home eligibility and Gallery |
| true | false | false | false | No public event view |
| false | any | any | any | No public event view |

- Homepage: select published records with `showOnHome: true`, sort `date` descending then ID ascending, and take up to `site.homeNewsLimit` (default six). Older records rotate off automatically. When a visible Home item is also eligible for Gallery, its first approved photo may be used as a thumbnail. Other Home entries are text-only. Manually set `showOnHome: false` to delist without deleting the archive entry. Set both `showOnHome: false` and `showInNews: false` to remove from both news surfaces. A record with `showInNews: false` may still appear on Home if independently enabled.
- News: published records with `showInNews: true`, date descending then ID ascending, no homepage limit. When a visible News item is also eligible for Gallery, its first approved photo may be used as a thumbnail. Stable archive anchor `/news/#news-<id>`.
- Gallery: published records with `showInGallery: true`, date descending then ID ascending, event-grouped photos in supplied order. Stable event anchor `/gallery/#event-<id>`.
- Project news: optional related announcements on Research use the News eligibility rule (`published && showInNews`) so a gallery-only/home-only/hidden event is not inadvertently exposed via a project. No independent project-news flag in v1. Show only existing published project associations. Use archive anchors for eligible items.
- A Home item that is not in News must not link to a missing News anchor; it can use an eligible Gallery anchor, approved external link, or display as unlinked text. Render only links to targets that will actually be present.
- No standalone event detail pages initially. Any future detail route, RSS or search must obey equivalent visibility checks; sitemap/metadata must not leak hidden content.
- An event date is not a scheduled deployment trigger. Publication takes effect after a successful approved build and deployment; no scheduler needed.

## 7. Research themes and site configuration

### Research themes

`src/data/research-themes.json` array entries:

| Field | Type / requirement |
| --- | --- |
| `id` | stable ID, required |
| `title` | text, required |
| `description` | short text, required |
| `published` | boolean, required |
| `showOnHome` | boolean, default `true` |
| `order` | optional integer |
| `icon` | optional supported icon key (validate allowed names; no arbitrary HTML) |

Project theme labels use published themes; homepage selects published themes with `showOnHome: true`, ordered by order/title/ID. The owner can add application and methodology themes without editing templates. Themes may be shared by multiple projects. Do not expose unpublished theme titles or links in public views. Link theme cards to Research only when meaningful; no extra theme detail pages required.

Example provisional record:

```json
[
  {
    "id": "knowledge-informed-ai",
    "title": "Knowledge-informed AI",
    "description": "Scientific knowledge, structured representations, and learning.",
    "published": false,
    "showOnHome": true,
    "order": 10
  }
]
```

### Site configuration

`src/data/site.json` single object; no duplication of canonical data in multiple files. Fields:

| Field | Type / requirement |
| --- | --- |
| `name` | text, required |
| `tagline` | text, required |
| `affiliation` | text, required |
| `siteUrl` | canonical HTTPS URL, required; `https://masinolab.com/` in production |
| `personalSiteUrl` | HTTP(S) URL, required |
| `contactEmail` | optional valid email |
| `links` | optional link array for shared footer |
| `piId` | optional person ID; must resolve to current person if set |
| `homeNewsLimit` | integer >= 0, default 6; 0 disables feed items |

Example:

```json
{
  "name": "Masino Lab",
  "tagline": "Advancing artificial intelligence for scientific discovery",
  "affiliation": "Clemson University",
  "siteUrl": "https://masinolab.com/",
  "personalSiteUrl": "https://aaronmasino.com/",
  "homeNewsLimit": 6
}
```

Share the canonical URL with Astro configuration or assert consistency at validation. Do not duplicate the setting without a check. Keep primary route/navigation structure in a small shared navigation definition; routine content edits do not require modifying it.

### Static narrative

Use `src/content/pages/home.md` for the homepage mission, `src/content/pages/biomedical-science.md` for the application narrative, and `src/content/pages/collaboration.md` for optional collaboration and recruitment text. Each uses its matching `id`, a `title`, a `description`, an optional `intro`, and a Markdown body. Home uses the description for metadata and the intro in the hero when supplied. Source the site name and tagline from `site.json`. These are route narratives and have no `published` flag. Add only owner-approved copy to production collections.

Research uses the same fields in `src/content/pages/research.md` for its title, subtitle, page description and introductory text. `src/content/pages/research-collaboration.md` supplies the collaboration heading and body. Contact links use `site.contactEmail`.

`src/content/pages/people.md` supplies the People page title, subtitle, description and introductory text.

`src/content/pages/news.md` and `src/content/pages/gallery.md` supply the News and Gallery titles, subtitles and descriptions. The Gallery record also supplies its introductory text.

## 8. Relationship model and resolution

| Source | Field | Target | Derived view |
| --- | --- | --- | --- |
| Project | `themes[]` | Theme | Project labels / theme association |
| Person | `projects[]` | Project | Person's project links; project's team |
| Output | `projects[]` | Project | Project scholarly output lists |
| Output | `relatedOutputs[]` | Output | Optional related version links |
| News | `projects[]` | Project | Related projects and eligible project news |
| News | `people[]` | Person | Optional approved member links |
| News | `outputs[]` | Output | Optional associated citation links |
| Site | `piId` | Person | PI block |

Use canonical IDs, not title text, as foreign keys. Construct collection indexes and reverse views centrally, not ad hoc on each page. Derive links from the same set of actually rendered public targets. For outputs (no detail route), link to a visible project citation anchor if implemented or to an approved external identifier; omit the link if there is no public destination. Do not create a fake route or empty link.

Resolve the raw record existence separately from the public eligibility check. A record can exist and be valid but intentionally unpublished. A project marked completed or archived remains a valid target; do not treat non-active status as missing. Filter unpublished targets, including all their display labels and URLs. This filtering applies to all views, not just primary listings. Freeform Markdown and explicitly authored external links are not automatically relational; review those too for stale or inadvertently disclosed content.

## 9. Validation and failure behavior

### Local preview versus release

A missing foreign key is not a schema type error (provided its value is syntactically a valid ID). Local preview should continue rendering valid records, skip unresolved relationships, and emit a warning containing collection, file, field and missing ID. Do not show raw broken IDs on public-style pages or throw on an absent lookup. Example:

```text
[CONTENT WARNING] src/content/people/example-member.md
  projects[1]: old-project — no matching project; omitted in preview.
```

Use plain validated ID strings plus a shared explicit cross-collection resolver/validator if Astro native `reference()` would introduce unwanted eager rejection in development. The implementation may use supported Astro references if it proves equivalent behavior. Do not assume native schema validation alone satisfies the hybrid policy. Structural schema errors, invalid YAML/JSON, missing required assets or loader errors may stop the dev server; graceful rendering is promised for validly shaped records with missing relationship targets, not all malformed inputs.

`npm run validate` performs strict release validation across the complete source dataset (including unpublished records). Detect duplicates before any loader overwrites; aggregate errors where possible, print actionable diagnostics, return nonzero if errors remain. `npm run build` calls strict validation before static production generation. GitHub Actions runs the same validation, type checks, tests and build before artifact upload/deployment. On failure, deploy nothing; the last successful deployment remains live (assuming hosting/domain configuration is unchanged). No mandatory internet access for these content gates.

```text
[CONTENT ERROR] src/content/people/example-member.md
  projects[1]: old-project — no matching project exists.
  Correct or remove the reference, or restore the target record.
Validation failed; production deployment must not proceed.
```

### Severity matrix

| Condition | Release outcome | Local expectation |
| --- | --- | --- |
| Missing project/person/theme/output target | Error, block | Omit relationship and warn |
| Duplicate ID in collection | Error, block | Explicit diagnostic; may stop loader |
| Invalid syntax, required field/type/enum, calendar date, unknown field | Error, block | May stop affected collection/render |
| Missing explicitly referenced image, unsafe asset path, required alt/caption absent | Error, block | Diagnostic; may stop asset/record loading |
| Gallery enabled with zero photos | Error, block | Diagnostic |
| Duplicate DOI or PMID across records | Error, block | Diagnostic |
| Published output has no project association | Error, block | Diagnostic |
| PI selection resolves to alumni | Error, block | Diagnostic |
| Existing unpublished target | Valid | Omit public relationship, no disclosure |
| Project has no team, theme, image or outputs | Valid | Omit empty optional sections |
| Missing optional headshot, job information, biography or link | Valid | Neutral fallback for headshot; omit other absent values |
| News has no photos and gallery disabled | Valid | Text-only rendering |
| External link temporarily unavailable | Warning/manual check | Retain approved URL; do not rely on network in required build |
| Future news date or suspected duplicate without identifiers | Warning | Review, no scheduling inference |

For duplicate references within an array, invalid URLs, impossible date/year combinations, or other schema violations, fail strict validation. Diagnostics should show record ID and path even for JSON arrays (index/field). Do not silently repair source data or add placeholder records to satisfy validation.

### Required acceptance tests (Phase 2)

Use isolated synthetic fixtures outside production collections; automate resolver/validator tests and verify actual rendered output in local preview/build. At minimum:

1. Valid records cross-link correctly in both directions; one output can appear under multiple projects without a duplicate source record.
2. Rename project title/file while preserving ID; all links and stable anchors still work. Detect duplicate IDs before overwrite.
3. Add 7+ dated news items; newest six eligible records appear; dates ties deterministic. Toggle each flag independently, including Home-only and Gallery-only; older eligible item fills homepage slot. Limit 0 works.
4. Set event `published: false` with all flags true; no public view, anchor, sitemap or metadata leak. All flags false also suppress every event view. Home-only records do not produce broken archive links.
5. Move member from current to alumni; no duplicate entry, historical project association retained and labeled. Missing headshot/employment is valid.
6. Set project completed/archived; history and links remain accessible. Unpublish it; all project labels/links disappear, related visible records still render. Existing hidden references are valid. Apply analogous tests to hidden people/themes/outputs.
7. Delete a referenced project; local preview continues, omits missing label, logs warning; strict validate/build exits nonzero before deploy. Fix the references, rebuild and confirm removed content is absent. Exercise missing person/theme/output IDs similarly.
8. Invalid date, schema, duplicate DOI, missing image, gallery without photos fail strict validation. Missing optional fields do not. Unpublished records still validate.
9. No fixtures, internal planning docs or unintended records in production output; verify generated HTML/links, image alt/captions and stable anchors. Test with no eligible news, no gallery, and no published projects/people; useful empty states with no invented content.
10. CI deployment gates use the same commands and prevent artifact deployment after deliberate validation failure; test local workflow logic or safe CI when authorized, without changing live hosting during foundation work.

## 10. Owner maintenance recipes

After Phase 2 the README should document these with actual filenames and commands:

| Task | Edit |
| --- | --- |
| Add news | Add one Markdown file; set `published` and view flags; add optional images |
| Delist homepage item | Set `showOnHome: false`; archive visibility unchanged |
| Gallery only | `showOnHome: false`, `showInNews: false`, `showInGallery: true`; include photos |
| Hide completely | `published: false` (does not make public source private) |
| Add project | One Markdown record, optional image; connect people/outputs through their own records |
| Retitle project | Change `title` only; keep `id` unchanged |
| Retire project | Change `status` to completed/archived; or unpublish |
| Permanently remove from current dataset | Delete source record; remove/reassign incoming references; delete unused public assets only after checking all references |
| Add member | One Markdown record, optional approved headshot |
| Change member projects | Edit their `projects` list; both pages update |
| Graduate member | Change `status: alumni`; add approved degree, graduation year and departure/employment details when known |
| Add scholarly output | Add one JSON object, associate project IDs |

Preview with `npm run dev` and run `npm run validate`, `npm run check`, `npm run test`, and `npm run build`. Inspect the static result with `npm run preview`. Development CI on `astro-redesign` and applicable pull requests runs checks and a build. The first release requires separately authorized Pages settings and a reviewed production merge, followed by manual dispatch from `main`. Automatic deployment after approved updates to `main` can be considered in Phase 7. Removing content from the live site requires a successful replacement deployment. Deletion does not erase public Git history or caches.

## 11. Implementation notes and references

This specifies behavior rather than a particular implementation of loaders. Use stable, supported APIs appropriate to the installed Astro version. Astro's built-in collections support local Markdown/JSON loaders and Zod schemas, with custom glob IDs; asset processing can use the supported content schema image helpers or a centralized tested local asset resolver. Ensure schemas and strict validation remain consistent; do not create two divergent contracts. Prefer one small shared validation/resolution module over broad abstractions. The source reader checks for duplicate IDs and validates local asset paths before the custom loader inserts records. The CLI and collections share Zod schemas. The collection store uses explicit IDs. Dev uses the shared relationship diagnostics to warn on dangling references, and the public resolver filters relationships before rendering. Fixture preview copies synthetic files from `tests/fixtures` into an isolated local workspace.

Official references:

- https://docs.astro.build/en/guides/content-collections/
- https://docs.astro.build/en/guides/images/
- https://docs.astro.build/en/guides/deploy/github/
