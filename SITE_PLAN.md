# Masino Lab website — Site plan

**Status:** Owner-approved architecture, visual direction, and content for the five primary pages. Phase 7A prepares the local release candidate.

**Target domain:** https://masinolab.com/  
**Companion website:** https://aaronmasino.com/  
**Scope:** Replacement laboratory website; maintain the existing site until the replacement is approved.

## 1. Purpose and positioning

Build a modern, maintainable laboratory website that communicates the group's collective research, people, scholarly outputs, and activities. It should attract prospective students, scientific collaborators, and research partners, and support collaboration across scientific disciplines without obscuring the laboratory's established biomedical expertise.

The personal website describes Aaron Masino's professional identity, methodological agenda, leadership, teaching, and complete CV. The lab site describes the group's actual projects, contributors, research outputs, and laboratory life. Link the two rather than duplicate their content. Do not reproduce the personal CV, individual teaching pages, or AIRISE leadership narrative.

### Homepage narrative

**Name:** Masino Lab  
**Tagline:** Advancing artificial intelligence for scientific discovery

Keep the approved hero introduction, illustration details, and mission in `src/content/pages/home.md`. The separate `biomedical-science.md` narrative describes biomedicine as the principal application domain and the relevance of the methodology across scientific disciplines. The `collaboration.md` narrative addresses prospective collaborators and students. Keep the lab name, affiliation, and tagline in `src/data/site.json`.

Do not assert non-biomedical projects, collaborations, grants, or results that have not been confirmed. Distinguish active, completed, and emerging research. Avoid publishing confidential proposals or unpublished findings without approval.

### Research directions

The three approved methodological themes live in `src/data/research-themes.json`.

- Knowledge-informed representation learning (`knowledge-informed-ai`, `network`).
- Inference under incomplete information (`inference-under-incomplete-information`, `scan-search`).
- Sequential decision-making and scientific discovery (`sequential-decision-making`, `workflow`), an emerging direction.

Confirm project mappings with the owner after reviewing the actual portfolio. Projects may span themes.

## 2. Information architecture

| Route | Navigation | Purpose |
| --- | --- | --- |
| `/` | Lab name/logo | Mission, research themes, latest news, collaboration and recruitment information |
| `/research/` | Research | Project descriptions, associated researchers, publications, conference outputs, optional resources |
| `/people/` | People | PI, current lab members, alumni, project links |
| `/gallery/` | Gallery | Approved photos of lab activities, conferences, milestones and other events |
| `/news/` | News | Chronological news archive |

Primary navigation order: Research, People, Gallery, News. Lab name links to Home. Provide a shared footer with approved institutional affiliations, contact details, links to the PI's personal website, lab research resources, and relevant recruitment information. A dedicated Join Us page, individual project pages, independent publications page, RSS feed, search/filtering UI, and CMS are out of initial scope. Reconsider only if a clear need emerges.

### Home

- Hero with lab affiliation, tagline, research proposition, links to Research and People, and the approved 2:1 illustration beneath the text.
- Mission, three research directions, and the biomedical application narrative from editable content.
- Automatically show up to six most recent eligible news items (configurable); date, title, concise summary, optional thumbnail and useful link.
- Link to the complete news archive. Respect independent news/home/gallery visibility controls.
- Concise collaboration and prospective student information using owner-approved wording; no unsupported position openings or promises.

### Research

- One browsable page with stable project anchors (`/research/#project-<id>`). No separate detail routes initially.
- Show active and completed projects in one ordered portfolio with visible status labels. At wide widths, display the first two projects in a two-column row and subsequent projects in three columns. Use two columns at intermediate widths and one on narrow screens. Keep archived projects in a separate section with their existing anchors.
- Each entry: title, short Markdown description, theme labels, optional illustration, associated current members and alumni (clearly labeled), scholarly publications, conference abstracts/presentations, optional software/data/project links and funding acknowledgments.
- Derive personnel and outputs from shared records. Never maintain duplicate project member or publication lists.
- Omit unavailable optional sections. Use one canonical scholarly output record per work/version where appropriate; keep preprints and peer-reviewed versions clearly distinguished.

### People

- PI profile, then current members in a responsive portrait/card grid; compact alumni section.
- Show name, role, headshot (optional neutral fallback), short biography if supplied, project links, optional approved external profiles.
- Show alumni in a compact text-only list, newest graduation year first, with the degree, mentoring relationship, current position and institution when supplied. Retain approved historical project associations and link to approved external profiles.
- Moving a member to alumni requires editing their existing record, not copying it.
- Prefer authentic, approved portraits; do not use fabricated photographs of actual members.

### News and Gallery

- Use one shared dated event/news collection. The same record can populate Home, News, Gallery, and related project views when eligible.
- News archive newest first; stable event anchors; support links to publications, projects and external event sources.
- Gallery: responsive, event-grouped image grid with meaningful alt text, captions, dates and optional credits; preserve image aspect ratio or use an approved crop without obscuring content.
- Support gallery-only events and text-only news. A simple link to a larger optimized image is sufficient; a custom lightbox is optional only if accessible and justified.
- News/gallery membership, ordering, and visibility are defined in `CONTENT_MODEL.md`.

## 3. Visual and interaction direction

A contemporary scientific aesthetic rather than a traditional faculty sidebar or commercial AI startup landing page. Visually related to the personal website but independently designed.

- Full-width header and hero; constrained readable content widths; reusable section layouts; generous whitespace; clear heading hierarchy.
- Off-white (`#F5F7FA`) body and white header with a midnight (`#101C2C`) hero and footer. Use slate (`#283747`) text, steel (`#A8B8C8`) secondary text on midnight, and brand teal (`#398F91`) for decorative accents.
- Use accessible teal (`#236E70`) for text links on light surfaces and white-text buttons, and light teal (`#75C5C5`) for dark-surface links and focus. Shared tokens are in `src/styles/site.css`.
- Clean sans-serif typography using a system stack or properly licensed, locally hosted fonts; avoid unnecessary external font dependencies.
- Restrained graph/knowledge-network motif, authentic lab photography, owner-approved scientific diagrams. No generic robot/brain stock art, distracting animation, decorative data implying research findings, or invented portraits.
- Standard responsive CSS Grid/Flexbox, accessible navigation, clear focus states, comfortable touch targets, meaningful link labels, and reduced-motion support.
- Target WCAG 2.2 AA where applicable; test contrast rather than assume palette colors pass. Responsive images, appropriate dimensions, optimized thumbnails and lazy loading below the fold; avoid cropping scientific figures.
- Use the compact network wordmark from `src/assets/brand/` in the shared header and footer, with Clemson affiliation as separate text. The standalone affiliation lockup is reserved for review and separately approved uses.
- Keep the approved WebP in `src/assets/hero/`. Render it at its original 2:1 proportions with a visible text equivalent and full-size link. Theme icons use the finite registry in `src/lib/schemas.ts` and local artwork in `src/assets/icons/`.

## 4. Technical architecture

- Astro, TypeScript, npm, local development in Codex/VS Code, static output and GitHub Pages hosting via GitHub Actions.
- Use current supported stable Astro and compatible Node LTS at initialization; document exact versions, pin the environment and commit the lockfile. Do not use beta APIs or unneeded integrations.
- Build-time content collections using Astro's supported content layer and Zod schemas. Use Markdown + YAML front matter for narratives and individual records, JSON for site configuration, themes and scholarly outputs. See `CONTENT_MODEL.md` for canonical field names and relationships.
- Lightweight shared CSS and component-scoped CSS; no Tailwind, frontend framework, runtime database, CMS or server unless the owner approves a change. Keep client-side JavaScript minimal and use progressive enhancement.
- Astro asset processing for local raster images; preserve suitable SVG scientific figures. Resolve image references and generate only intended public assets where practical. Do not treat asset omission as a security boundary.
- Centralized content resolver and validator. Render tolerant local previews for missing cross-record references; strict pre-deployment validation. Record schemas and validation should share definitions or be demonstrably consistent. See `CONTENT_MODEL.md`.
- No required external data/API access during content validation or production rendering. Bibliographic metadata is stored locally; optional DOI/PubMed import utility may be proposed later, never required for production.
- Static HTML, semantic markup, canonical URL, unique page titles/descriptions, social metadata, sitemap, robots.txt, favicon, and useful 404 page.
- Avoid third-party analytics, tracking, remote embeds and unnecessary external services by default.

### Proposed repository organization

```text
masino-lab.github.io/              # existing masino-lab repository
  AGENTS.md
  SITE_PLAN.md
  CONTENT_MODEL.md
  README.md                         # setup, maintenance and release guide
  package.json
  package-lock.json
  astro.config.mjs
  tsconfig.json
  src/
    content.config.ts
    content/
      pages/                        # static narrative Markdown
      projects/                     # one Markdown record per project
      people/                       # one Markdown record per person
      news/                         # one Markdown record per event/news item
    data/
      site.json
      research-themes.json
      publications.json
    assets/
      people/
      projects/
      gallery/
    components/
    layouts/
    lib/                            # content queries/resolution, shared schemas
    pages/                          # Astro routes, not editor-facing content
    styles/
  scripts/                          # validation, optional later helpers
  tests/                            # fixtures/tests, excluded from public output
  templates/                        # editor starter files, excluded from public output
  public/                           # only deliberately public static assets
  .github/workflows/
```

This is a proposed architecture, not an instruction to generate empty scaffolding during Phase 1. Codex may propose minor implementation-level adjustments that preserve the editor-facing contract; material changes require approval.

## 5. Development and release process

Develop exclusively on `astro-redesign` in the existing `masino-lab/masino-lab.github.io` repository. The production branch is `main`, and GitHub Pages continues serving the legacy site during development. Build-only CI runs on the development branch and applicable pull requests. The initial release requires an explicitly approved in-place switch to the GitHub Actions publishing source, a reviewed merge into `main`, and manual deployment of the reviewed revision. Preserve the existing `masinolab.com` domain and the independent `ml4g.masinolab.com` teaching site. Consider automatic deployment of approved updates to `main` at the Phase 7 review.

| Phase | Scope | Owner review gate |
| --- | --- | --- |
| 1 — Planning and architecture | Review specifications; assess local environment; identify ambiguities, implementation risks and dependency choices | Approve technical plan and scope |
| 2 — Design and technical foundation | Initialize Astro, schemas/validator, reusable layout, responsive styling, navigation, route shells, fixture-based behavior tests, documentation | Approve design and content model implementation |
| 3 — Homepage and Laboratory Identity | Integrate the approved narrative, research directions, illustrated hero and shared identity | Review the implemented homepage and vector wordmark |
| 4 — Research and projects | Inventory confirmed projects, descriptions, scholarly outputs, figures, cross-links | Approve public project records and attribution |
| 5 — People | Populate current members, PI and alumni; permissions, headshots and associations | Approve personnel content and photos |
| 6 — News and gallery | Populate approved event records, archive and gallery; verify visibility controls and image optimization | Approve event copy and photos |
| 7A — Pre-launch audit and release preparation | Local and read-only validation, review public repository exposure, verify legacy recovery, prepare hosted CI and launch procedures | Owner reviews audit, disclosures, and launch procedure |
| 7B — Hosted validation and production release | Approved public branch push and CI, release PR, controlled Pages source switch, approved merge and manual deployment, live smoke test | Explicit permission for public and production actions |

Phase 2 must test relationships and lifecycle behavior with clearly marked synthetic fixtures outside the production collections before real content is introduced. Use a local-only preview mechanism or temporary fixture dataset; never include fixture records in production. Later phases populate data and refine presentation, not redesign the contract without approval.

### Validation and launch gates

- Local dev, content validation, type checking, production build and preview must work with documented commands.
- CI enforces validation and type checking before artifact upload/deployment. Failed checks must not replace the last successful live deployment.
- Inspect desktop, tablet and narrow mobile layouts (at least 1440, 768, 390, 320 px); keyboard navigation, contrast, focus, image alt text, overflow, link/anchor integrity, empty states and performance.
- Validate all route relationships, stable anchors, visibility flags, and fixture exclusion. Inspect generated HTML, sitemap and asset output for accidental content exposure; no internal planning or private documents in public output.
- Verify the actual GitHub account/repo, branch, Pages deployment configuration and custom domain requirements. Use official Astro/GitHub guidance for the versions selected; production canonical URL is `https://masinolab.com/` and the custom-domain site is intended to be served at root. Test any staging base path separately.
- Audit existing paths, inbound links, hosting, DNS records, redirects and HTTPS before cutover. Preserve unrelated records, especially `ml4g.masinolab.com` and mail services. Avoid taking over the personal site's domain or repository.
- Record the legacy commit and publishing source before launch. For first-release rollback, restore the legacy files and tracked CNAME with a forward revert as needed, then reselect the recorded branch source. For later Astro releases, revert and manually build and deploy the last known-good source. Keep the current DNS mapping.
- Do not commit, push, create remote repositories, alter Pages settings, publish, or modify DNS without explicit owner authorization.

## 6. Maintenance objectives

Routine content changes should require only Markdown, JSON and image edits. The owner should not need to touch CSS, TypeScript or page templates to add a project, announce news, change a student's project associations, or move a member to alumni. One change should update all applicable rendered views. The README will document concrete add/edit/hide/archive/delete examples, validation commands, troubleshooting, public repository privacy limitations, and approved deployment/rollback procedures.

## 7. Authoritative sources and open decisions

- `CONTENT_MODEL.md`: approved design contract for records, lifecycle, visibility, validation and relationship semantics.
- `AGENTS.md`: persistent agent operating rules and approval boundaries.
- Owner-approved content handoffs in later phases: final editorial text and verified public data.
- Current lab site: https://masinolab.com/ (migration inventory only; not automatically approved for republication).
- Personal site: https://aaronmasino.com/ (related identity, not a source for unverified lab claims).
- Official Astro documentation: https://docs.astro.build/en/guides/content-collections/ ; https://docs.astro.build/en/guides/images/ ; https://docs.astro.build/en/guides/deploy/github/ .

Open for release review: photo permissions, authenticated Pages settings, and the choice of a post-launch publication trigger. The repository-specific cutover and rollback procedure is in [README.md](README.md).
