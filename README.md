# Masino Lab website

Astro source for [masinolab.com](https://masinolab.com/). Redesign work goes on `astro-redesign` in the existing repository. `main` serves the legacy site until the approved release. The redesign includes the homepage, research portfolio, People, News, and Gallery.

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
| Update project relationships | Edit a person's or output's `projects` IDs, or an event's `projects`, `people`, and `outputs` IDs. The Research page derives its lists from those records. |
| Add news | Copy `templates/news.md` to `src/content/news/<id>.md`. Use a quoted `"YYYY-MM-DD"` or `"YYYY-MM"` date and enter an approved summary or Markdown body for the news feed. |
| Add a gallery-only event | Copy `templates/gallery-event.md` to the same news directory. Add a photo with approved alt text and caption, and enable `showInGallery`. Keep `showOnHome` and `showInNews` false for a gallery-only event. |
| Add a scholarly output | Copy the JSON object in `templates/scholarly-output.json` into the array in `src/data/publications.json`. Replace all sample values, preserve author order, and include at least one valid project ID before publishing. |
| Update the homepage | Edit `src/content/pages/home.md` for the mission, SEO description, hero intro and illustration details. Edit `biomedical-science.md` and `collaboration.md` in that directory for their respective sections. Keep each record ID. Edit the name, tagline, affiliation, approved contact email, and feed limit in `src/data/site.json`. |
| Update research directions | Edit `src/data/research-themes.json`. Keep the approved IDs `knowledge-informed-ai`, `inference-under-incomplete-information`, and `sequential-decision-making` so project associations survive title changes. |
| Update the Research narrative | Edit `src/content/pages/research.md` for the introduction and page metadata, and `src/content/pages/research-collaboration.md` for the collaboration section. Home, Research, and the footer share `contactEmail` in `src/data/site.json`. |
| Update the People introduction | Edit `src/content/pages/people.md` for the introduction and page metadata. |
| Update the News or Gallery introduction | Edit `src/content/pages/news.md` or `src/content/pages/gallery.md` for the subtitle and metadata. The Gallery Markdown body provides its introduction. |
| Retitle, hide, or archive | Edit the title and keep the ID. Set `published: false` to hide a record. Set a project’s `status` to `completed` or `archived` to keep its public history and anchor. |
| Delist news from Home | Set `showOnHome: false`. The archive and gallery use independent flags. Eligible older news fills the slot automatically. |
| Delete a record | Remove its source file or JSON object. Run validation to find incoming references, and remove or reassign each one. Remove an asset only after checking all records that use it. The next approved release removes the old public page content. |

Keep IDs stable and use lowercase letters, digits, and single hyphens. Put approved photos and figures in `src/assets/people/`, `src/assets/projects/`, or `src/assets/gallery/` and refer to them from the Markdown file using relative paths such as `../../assets/gallery/event.jpg`. Keep meaningful alt text and credits where appropriate. Project membership comes from people records, and output and event associations come from their own records. The public views omit hidden targets and empty optional sections.

News covers publications, grants, student achievements, PI news, and noteworthy research outputs. For routine lab events, use the Gallery-only flags. Use a month-only date when the day is unknown. Exact dates appear before month-only entries in the same month, and IDs settle ties. Gallery displays each event once, with photos and captions in the supplied order. Confirm permission to publish each photo and any depicted third-party material before pushing it to the public repository.

Alumni appear in descending `graduationYear` order, with unknown years last. Use `order` to break a tie within a graduation year. Use `departed` for lab departure when known. Alumni entries are text-only, and optional employment and external links render when supplied. Confirm publication permission for portraits and retain source photos outside the repository.

Active and completed projects share the Research grid. Set `order` to place projects in that grid. The first two ordered cards receive wider columns on desktop, and archived projects appear below in a separate section. Editing titles, order, or lifecycle status preserves links at `/research/#project-<id>`. Give each figure meaningful alt text and use its optional caption to explain the illustration. The card gives readers access to the full-size source.

When the PhenoGnet AMIA proceedings are published, edit `phenognet-amia-2026` in `src/data/publications.json` in place. Change `type` from `presentation` to `conference-proceeding`, set the verified publication year/date, venue, and available DOI, PMID or article URL, and replace the forthcoming text in `citationDetails` with the final citation details. Keep the ID and the distinct arXiv link. Use `relatedOutputs` if the preprint later has its own approved record.

When validation reports a file, record ID, and field, correct that source field and rerun the command. Restore a missing relationship target or update every referencing record. For an image error, check the filename and case, the path relative to the Markdown file, and the required alt text or caption. Resolve duplicate IDs or publication identifiers at the source. After corrections, rerun all gates and review the generated site.

## Maintain the laboratory identity

- The homepage hero uses the approved `src/assets/hero/masino-lab-hero.webp` at its original 2:1 proportions. Its optional `image` in `home.md` follows the shared `src`, `alt`, `caption`, and `credit` format and asset validation rules. Keep the alt text and a visible caption that conveys the diagram labels when replacing the image. The same full-resolution asset supplies the homepage social preview.
- The white header and midnight footer use the appropriate compact SVG wordmark in `src/assets/brand/`. Clemson affiliation is separate text. Keep the full lockups, original raster references, and handoff preview outside `public/`. The simplified favicon and its fallbacks are in `public/`.
- Shared palette tokens live in `src/styles/site.css`. Use midnight, slate, steel, and off-white for surfaces and text, and the semantic teal variants for contrast. The theme icon registry in `src/lib/schemas.ts` accepts `network`, `scan-search`, and `workflow` using SVGs in `src/assets/icons/`, plus the Phase 2 `layers` and `spark` keys. Keep the Lucide license notice with the supplied geometry.

## Release procedure

The following steps apply to `masino-lab/masino-lab.github.io`. Each public or production action during the initial release requires owner authorization.

### First public push and hosted CI

1. On `astro-redesign`, select only the intended source, tests, and documentation for the approved commit. Review the staged names and content and every commit reachable from `astro-redesign` that is absent from `origin/main`. Keep handoffs, candidate screenshots, local tooling, generated files, and unapproved research or media out of public Git history. Rebuild and review the exact candidate. Check the remote and branch again before the first push.
2. After authorization, push the reviewed `astro-redesign` commit to the existing `origin`. Open **Actions → Validate Astro site** and match the push run to the exact candidate SHA. Verify that the `checks` job succeeds at `npm ci`, validation, type checking, tests, and build. This workflow uses read-only repository permissions and produces no Pages artifact or deployment.
3. After authorization, open the release PR with base `main` and head `astro-redesign`. Wait for the PR run and review its diff, commit range, disclosures, screenshots, and build. A new candidate commit requires a fresh pass and review. Leave the PR open until the owner approves the production cutover and merge.

### Initial production cutover

1. Before the cutover, record the successful deployed legacy revision and the current remote `main` revision. The existing local `legacy-v1` tag identifies the known legacy checkpoint. Verify it against the deployment record, and retain an archive of its tree with the root `CNAME`, `index.html`, and supporting assets. Record the settings shown in **Settings → Pages** for the current source, branch and folder, custom domain, and Enforce HTTPS. Check domain verification, Actions policies, and the `github-pages` environment branch and reviewer rules. Confirm that `masinolab.com`, its redirects, and the teaching and personal sites behave as expected.
2. During the authorized cutover window, select **GitHub Actions** as the Pages publishing source before merging the Astro tree into `main`. Keep `masinolab.com` and HTTPS configured in Pages. Preserve the root `CNAME` in Git for legacy recovery. The Actions deployment uses the Pages custom-domain setting. Keep DNS, mail records, and the teaching and personal sites outside the cutover.
3. Merge the approved PR and record the resulting full SHA on `main`. Verify that its tree matches the reviewed candidate and that the release workflow appears in **Actions → Release Astro site to GitHub Pages**. Select **Run workflow**, choose `main`, and pass its reviewed full SHA as `release_sha`. The build refuses a different SHA and runs the same five gates before uploading `dist/`. Review the run and approve its `github-pages` deployment in GitHub if the environment requires a reviewer.
4. Confirm the successful deployment SHA and production URL. Smoke-test the five primary routes, `/index.html`, a missing route, project and news anchors, a full-size figure and gallery photo, contact links, sitemap, robots, favicon, and HTTPS redirects. Recheck the teaching subdomain and personal site. Record the successful SHA and run URL for future rollback.

### Failed runs and rollback

- For a failed or missing run, check the event, branch, reviewed SHA, and first failing job or step. For a build failure, reproduce the step locally and submit the correction for review. For upload or deploy failure, inspect the Pages source, Actions policy, `github-pages` branch and reviewer restrictions, and whether the build uploaded the `github-pages` artifact. The deploy job needs Pages write and OIDC token write permissions. Verify the custom domain and certificate in Pages if the run succeeds but the site fails its smoke test.
- If aborting before the Astro merge, restore the recorded legacy branch and folder source if it was switched. If aborting after the merge, restore the legacy publishing tree on `main` with an approved forward revert or restore commit, compare it with the checkpoint, then reselect the recorded legacy branch and folder. Wait for the legacy Pages deployment to succeed and verify the live homepage and redirects. Keep the custom-domain configuration and DNS in place.
- After a successful Astro launch, roll back a bad update through a reviewed revert on `main`. While deployment remains manual, dispatch the release workflow using the new revert commit's full SHA. Verify the replacement deployment and affected routes.

### Routine updates after launch

Make and preview approved edits locally. Run the documented checks, review the staged diff and public asset permissions, then commit the intended files and open a PR from a development branch. Require the hosted **Validate Astro site / checks** result and review before merging into `main`. Keep the release manual for the first launch. After a stable release and separate approval, use protected `main`, required PR checks and review, and a production workflow triggered by updates to `main` that repeats the same build and validation gates before publishing to the same environment. Retain deployment serialization and the reviewed revert procedure.

For the architecture and content contract, see [SITE_PLAN.md](SITE_PLAN.md) and [CONTENT_MODEL.md](CONTENT_MODEL.md). For Pages behavior, see [publishing sources](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), [custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages), and [custom domains](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site).
