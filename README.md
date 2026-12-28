# Masino Lab website

Astro source for [masinolab.com](https://masinolab.com/). Redesign work goes on `astro-redesign` in the existing repository. `main` serves the legacy site until the approved release. The redesign includes the approved homepage, research portfolio, and People page.

## Local setup

Use Node **24.24.0** and its bundled npm **11.21.3**. The Node version is in `.node-version`. Select it with your existing version manager, or unpack the matching archive from the [Node.js 24.24.0 release](https://nodejs.org/en/blog/release/v24.24.0) under the ignored `.tooling/` directory and prepend its `bin` directory to your shell’s `PATH`. The macOS arm64 archive yields `.tooling/node-v24.24.0-darwin-arm64/bin`.

```sh
# With the project-local macOS arm64 installation
export PATH="$PWD/.tooling/node-v24.24.0-darwin-arm64/bin:$PATH"
export ASTRO_TELEMETRY_DISABLED=1
node --version
npm --version
npm ci
```

`ASTRO_TELEMETRY_DISABLED=1` is useful in restricted environments. It keeps Astro from trying to create a per-user preferences directory. `npm ci` uses the pinned lockfile and needs registry access when dependencies are absent from the cache. Content validation and rendering use local files.

## Preview and checks

| Command | Purpose |
| --- | --- |
| `npm run dev` | Preview the project’s actual content at `http://localhost:4321/`. Missing relationship targets are logged and omitted. |
| `npm run dev:fixtures -- --port 4322` | Review the populated Home, Research, People, Gallery, and News routes at `http://127.0.0.1:4322/` using the synthetic Example Research Lab. |
| `npm run validate` | Check every real source record and relationship, including unpublished records. |
| `npm run check` | Run Astro and TypeScript diagnostics. |
| `npm run test` | Run content unit tests, fixture and fixture-free builds, live edit tests, and workflow checks. A local loopback listener is required. |
| `npm run build` | Run strict validation before generating the static site in `dist/`. |
| `npm run preview` | Serve the generated production build locally. |

Fixture preview copies the site into a temporary directory, substitutes the synthetic content from `tests/fixtures/src/`, and links the installed dependencies. The console prints the temporary path for experiments. Edit actual content under `src/` using `npm run dev`. Edit the temporary copy if testing changes in an open fixture preview. Relaunch fixture preview to pick up changes to the source fixture files or shared layouts. The temporary workspace is cleaned up when the fixture command stops normally or receives Ctrl-C.

Content add, edit, rename, and delete operations refresh the running dev server. Reload the browser if it does not refresh automatically. If a structural error is introduced while editing, the loader reports it and keeps the previous valid collection snapshot until it can load the corrected files. At startup a structural error can prevent preview. Changes to Astro configuration or the canonical URL may restart the dev server. Strict builds always rescan the source files and fail on structural and dangling-reference errors. Astro may warn about empty collections in the fixture-free foundation build. The content validator treats empty collections as valid.

## Add and maintain content

Copy the appropriate starter from [templates/](templates/) and replace all sample values. Mark records `published: true` only after the wording, links, and media have been approved. Data may be visible in this public repository even while unpublished. Keep private information, sources, and original sensitive imagery outside the repository. The fixture images are synthetic, and the legacy hero and brand images are retained for review under `style/` and `resources/` outside the Astro asset pipeline.

| Task | Edit |
| --- | --- |
| Add a project | Copy `templates/project.md` to `src/content/projects/<id>.md`. Set the ID, title, lifecycle status, and description. Add themes and resources only where applicable. |
| Add a member | Copy `templates/person.md` to `src/content/people/<id>.md`. Add optional biography, approved headshot, and project IDs. Choose the PI with `piId` in `src/data/site.json`. |
| Move a member to alumni | Edit the existing record to `status: alumni`, retaining its ID and appropriate project links. Add approved `degree` and `graduationYear` when known. See `templates/alumni.md` for optional fields. |
| Add news | Copy `templates/news.md` to `src/content/news/<id>.md`. Use a quoted calendar date and enter an approved summary or Markdown body for the news feed. |
| Add a gallery-only event | Copy `templates/gallery-event.md` to the same news directory. Add a photo with approved alt text and caption, and enable `showInGallery`. Keep `showOnHome` and `showInNews` false for a gallery-only event. |
| Add a scholarly output | Copy the JSON object in `templates/scholarly-output.json` into the array in `src/data/publications.json`. Replace all sample values, preserve author order, and include at least one valid project ID before publishing. |
| Update the homepage | Edit `src/content/pages/home.md` for the mission, SEO description, hero intro and illustration details. Edit `biomedical-science.md` and `collaboration.md` in that directory for their respective sections. Keep each record ID. Edit the name, tagline, affiliation, approved contact email, and feed limit in `src/data/site.json`. |
| Update research directions | Edit `src/data/research-themes.json`. Keep the approved IDs `knowledge-informed-ai`, `inference-under-incomplete-information`, and `sequential-decision-making` so project associations survive title changes. |
| Update the Research narrative | Edit `src/content/pages/research.md` for the introduction and page metadata, and `src/content/pages/research-collaboration.md` for the collaboration section. Home, Research, and the footer share `contactEmail` in `src/data/site.json`. |
| Update the People introduction | Edit `src/content/pages/people.md` for the introduction and page metadata. |
| Retitle, hide, or archive | Edit the title and keep the ID. Set `published: false` to hide a record. Set a project’s `status` to `completed` or `archived` to keep its public history and anchor. |
| Delist news from Home | Set `showOnHome: false`. The archive and gallery use independent flags. Eligible older news fills the slot automatically. |
| Delete a record | Remove its source file or JSON object. Run validation to find incoming references, and remove or reassign each one. Remove an asset only after checking all records that use it. The next approved release removes the old public page content. |

Keep IDs stable and use lowercase letters, digits, and single hyphens. Put approved photos and figures in `src/assets/people/`, `src/assets/projects/`, or `src/assets/gallery/` and refer to them from the Markdown file using relative paths such as `../../assets/gallery/event.jpg`. Keep meaningful alt text and credits where appropriate. Project membership comes from people records, and output and event associations come from their own records. The public views omit hidden targets and empty optional sections.

Alumni appear in descending `graduationYear` order, with unknown years last. Use `order` to break a tie within a graduation year. Use `departed` for lab departure when known. Alumni entries are text-only, and optional employment and external links render when supplied. Confirm publication permission for portraits and retain source photos outside the repository.

Active and completed projects share the Research grid. Set `order` to place projects in that grid. The first two ordered cards receive wider columns on desktop, and archived projects appear below in a separate section. Editing titles, order, or lifecycle status preserves links at `/research/#project-<id>`. Give each figure meaningful alt text and use its optional caption to explain the illustration. The card gives readers access to the full-size source.

When the PhenoGnet AMIA proceedings are published, edit `phenognet-amia-2026` in `src/data/publications.json` in place. Change `type` from `presentation` to `conference-proceeding`, set the verified publication year/date, venue, and available DOI, PMID or article URL, and replace the forthcoming text in `citationDetails` with the final citation details. Keep the ID and `relatedOutputs` links to the distinct arXiv version. Keep a conference program URL under `links` with a descriptive label.

## Maintain the laboratory identity

- The homepage hero uses the approved `src/assets/hero/masino-lab-hero.webp` at its original 2:1 proportions. Its optional `image` in `home.md` follows the shared `src`, `alt`, `caption`, and `credit` format and asset validation rules. Keep the alt text and a visible caption that conveys the diagram labels when replacing the image. The same full-resolution asset supplies the homepage social preview.
- The white header and midnight footer use the appropriate compact SVG wordmark in `src/assets/brand/`. Clemson affiliation is separate text. Keep the full lockups, original raster references, and handoff preview outside `public/`. The simplified favicon and its fallbacks are in `public/`.
- Shared palette tokens live in `src/styles/site.css`. Use midnight, slate, steel, and off-white for surfaces and text, and the semantic teal variants for contrast. The theme icon registry in `src/lib/schemas.ts` accepts `network`, `scan-search`, and `workflow` using SVGs in `src/assets/icons/`, plus the Phase 2 `layers` and `spark` keys. Keep the Lucide license notice with the supplied geometry.

## Development and production

- **Development** is on `astro-redesign`. Development CI runs checks and a production build on that branch and applicable pull requests. It has no Pages deployment job or Pages artifact upload.
- **Initial launch** requires separate owner authorization to switch this repository’s Pages source from the verified legacy branch configuration to GitHub Actions, merge the reviewed revision into `main`, and dispatch the production workflow from `main` with the approved commit’s full SHA. The workflow checks that SHA, runs the same strict checks as development CI, and uploads `dist/` only after success. The deploy job uses the existing `github-pages` environment. Review its access rules and confirm the custom domain, HTTPS, and exact legacy source before launch. Keep the DNS and `ml4g.masinolab.com` mapping intact.
- **Post-launch maintenance** may deploy automatically after approved changes to `main` and successful validation. The trigger and required approvals are Phase 7 decisions. The prepared release workflow is manual.

For a first-release rollback, record the previous commit and Pages source before switching. If needed, restore the legacy files and root `CNAME` via an approved forward revert, restore that publishing source, then verify the live legacy homepage and teaching site. Roll back later Astro releases via an approved revert and the same manual workflow. See [SITE_PLAN.md](SITE_PLAN.md) and [CONTENT_MODEL.md](CONTENT_MODEL.md) for the architecture and editorial contract.
