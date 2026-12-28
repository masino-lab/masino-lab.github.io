# AGENTS.md — Masino Lab website

## 1. Purpose and authority

This repository is for the replacement Masino Lab website at `https://masinolab.com/`. It is a static, content-driven Astro site, distinct from the PI's personal website at `https://aaronmasino.com/`.

Read `SITE_PLAN.md` and `CONTENT_MODEL.md` before implementing changes. Read `README.md` once present, and the relevant owner-approved phase handoff(s). The owner's latest explicit instruction takes priority; do not silently reconcile conflicting specifications or alter the content model. Report conflicts and propose a resolution.

## 2. Work scope and approvals

- Work in `masino-lab/masino-lab.github.io`. Verify the current directory, branch, and Git status before editing. Keep redesign work on `astro-redesign`. The production branch is `main`. Do not edit or publish the live lab site, PI site, or teaching site during development.
- Preserve unrelated owner changes and work from other phases. Never discard uncommitted work or run destructive Git commands.
- Phase 1 is planning/assessment only. Do not scaffold, install packages, implement pages, or change remote resources until the owner authorizes Phase 2 or a later scoped task.
- Once authorized, perform routine scoped local implementation and validation without unnecessary confirmation. For major architecture, schema, design, dependency or scope changes, present the proposed change and rationale before proceeding.
- Do not commit, push, merge, create/rename remote repositories, deploy, change Pages settings, change DNS, rewrite history, or publish public content without explicit owner approval. A push to the deployment branch can publish the website; treat it as a release.
- If something is blocked, provide the most useful partial result and exact outstanding steps. Never claim checks passed that were not run.

## 3. Architecture and simplicity

Use Astro static output, TypeScript, npm, a compatible supported Node LTS, build-time collections and Zod, lightweight CSS, and GitHub Pages with GitHub Actions. Prefer existing project conventions and stable official APIs. Pin versions/lockfile and avoid unnecessary dependencies. No runtime database, CMS, server, frontend framework, tracking, required external APIs, or separate publication site in v1.

Keep content separate from presentation. Routine updates must be possible using Markdown, YAML front matter, JSON and images. Do not duplicate relationships or editorial text in components. Use small reusable components, a shared resolver, deterministic sorting, and shared schema definitions or tested schema consistency. Keep the content validator small and explicit; do not turn this project into a general CMS.

The stable front-matter `id` (or JSON record `id`) is canonical. Ensure Astro loader IDs, resolver keys, and anchors are consistent. Detect duplicate IDs before loader overwrite is possible. Do not infer keys from mutable titles. Changing file location must not change relationships if the ID remains unchanged.

## 4. Editorial and research integrity

- Preserve approved scientific terminology, scope, authorship, project status, and publication type. Distinguish published work, preprints, conference abstracts and presentations; do not imply peer review or invent findings, affiliations, dates, citations, grants or collaborators.
- Emphasize AI methodology and scientific discovery while acknowledging biomedical science as the established principal application. Do not fabricate non-biomedical collaborations or announce prospective work as completed.
- Keep lab content distinct from personal CV, teaching and leadership content. Link to the personal site and external educational resources where appropriate.
- Treat homepage mission, candidate themes and examples in planning documents as draft/provisional until approved. Populate real records from owner-provided or verified public sources; do not publish illustrative placeholders.
- Verify bibliographic data and external links when feasible; report uncertain metadata or links. Never silently replace owner-approved text or URLs with unverified alternatives.
- Use descriptive links and approved concise content. Do not add long copied abstracts or copyrighted illustrations without appropriate permission/license.

## 5. Privacy, photos and public repository hygiene

Only commit content and assets suitable for public release, including when `published: false`. A hidden record is a display control, not confidentiality, and deletion does not erase public Git history. Do not put private CV sources, grant drafts, unpublished findings, restricted datasets, participant information, credentials, raw sensitive photographs or internal notes in the repository. Do not put confidential content in `public/`, which is copied to the deployed site. Follow applicable institutional/data obligations.

Obtain owner confirmation that personnel details, photographs, captions and third-party resources may be published. Do not infer sensitive attributes or alumni employment. Use authentic photos or a neutral fallback, strip unnecessary EXIF/GPS and other personal metadata, and document image credits/permissions as appropriate. Do not scrape or generate likenesses of lab members without authorization. Avoid exposing identifiable research participants or unpublished poster details.

Inspect production artifacts and tracked files for unintentionally exposed content. Flag concerns without repeating sensitive details. If inappropriate content is already committed, alert the owner; do not rewrite history or attempt to purge remote data independently.

## 6. Content model and validation

Implement `CONTENT_MODEL.md` exactly unless a revision is approved. In particular:

- All public record views filter `published` first. Home, News and Gallery use their own independent visibility flags. Home news is automatically sorted and capped; no manual delisting is required for normal news rotation.
- People own their project associations; scholarly outputs and news own their respective project associations. Derive reverse views; do not store duplicate lists in project records.
- Projects may be active, completed or archived; people may be current or alumni. Lifecycle changes retain stable IDs and associations. Missing optional information is legitimate.
- Missing cross-record targets are omitted from local preview and identified with actionable warnings. Schema/syntax errors may still stop local rendering; do not promise a fully tolerant preview for malformed files.
- `npm run validate` is strict for production-blocking content errors, reports source file/field/ID, and exits nonzero on failure. `npm run build` must enforce validation before generating a release. CI must run the same gates before artifact upload/deploy. Do not suppress errors to make builds pass.
- Existing unpublished targets are filtered from public relationships without exposing their titles, links or associated metadata. Explicitly supplied missing assets, invalid records, dangling IDs, and duplicate IDs are errors. Optional absent assets/fields are normal. External link availability is a warning/manual review item, not a mandatory network dependency.
- Keep fixtures outside production collections. Test invalid references, deletion, unpublished relationships, flag combinations, sort/limit, lifecycle transitions, duplicate IDs, and empty/optional fields. Inspect generated output to verify suppression.

## 7. Accessibility, visual quality and performance

Use the visual direction in `SITE_PLAN.md`. Maintain semantic HTML, readable typography, accessible navigation and keyboard focus, sufficient contrast, descriptive links, meaningful alt text, appropriate heading hierarchy and reduced-motion preferences. Ensure usable layouts at 1440, 768, 390 and 320 px. Avoid horizontal overflow and distorted images. Use responsive optimized raster images; preserve readable scientific SVGs. No unnecessary client-side JS, remote embeds, animations or heavy dependencies. A custom interaction requires a clear user need and accessible behavior.

## 8. Required development commands and checks

In Phase 2 establish and document:

- `npm ci` — reproducible dependency installation from lockfile.
- `npm run dev` — local preview.
- `npm run validate` — strict content validation.
- `npm run check` — Astro/TypeScript checks.
- `npm run test` — focused automated content/resolver tests.
- `npm run build` — strict validation then static production build (normally `dist/`).
- `npm run preview` — serve the generated build locally.

Use these once available; if a command does not yet exist, report it rather than claiming completion. Keep `README.md` current. A failed validation/check/test/build must prevent release. Browser and external link checks complement automated checks; report any environment or network limitation.

## 9. Deployment and domain safety

Keep existing `masinolab.com` live throughout development. Preserve `ml4g.masinolab.com`, personal site and unrelated DNS/mail records. Verify actual remote owner/name, Pages site type, branch, staging/base paths, workflow permissions, domain ownership/verification, HTTPS, redirects, and existing DNS before proposing changes. Development CI is build-only. The initial release requires explicit authorization for the in-place Pages publishing-source switch, the reviewed production merge, and the manual deployment. Consider automatic deployment after approved updates to `main` at the Phase 7 review. Preserve the custom domain, tracked legacy CNAME, DNS, and teaching host during development. Use the official Astro/GitHub Pages guidance for the selected versions and prepare a rollback path. Never assume live hosting details from the repository folder name.

## 10. Completion reports

For each authorized phase provide: work completed, modified files, implementation choices and any deviations, commands and results (including failures), screenshots if relevant and supported, content/visibility/relationship tests, unresolved editorial or technical issues, local review instructions, and next approval gate. Distinguish completed work from recommendations. Leave changes local unless the owner separately authorizes a specific remote action.
