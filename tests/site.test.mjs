import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { copyFile, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { test } from 'node:test';
import { parse } from 'yaml';
import { fixtureWorkspace } from '../scripts/fixture-workspace.mjs';

const env = { ...process.env, ASTRO_TELEMETRY_DISABLED: '1', NO_COLOR: '1' };

function command(cwd, executable, args) {
  return new Promise((resolve) => {
    execFile(executable, args, { cwd, env, timeout: 70_000 }, (error, stdout, stderr) => {
      resolve({ status: error?.code ?? 0, output: stdout + stderr });
    });
  });
}

const npm = (cwd, ...args) => command(cwd, 'npm', args);

async function filesUnder(directory) {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true });
  return entries.filter((entry) => entry.isFile()).map((entry) =>
    path.relative(directory, path.join(entry.parentPath, entry.name)));
}

async function htmlAt(directory, page = '') {
  return readFile(path.join(directory, 'dist', page, 'index.html'), 'utf8');
}

function articleAt(html, id) {
  const start = html.indexOf(`id="${id}"`);
  return start < 0 ? '' : html.slice(start, html.indexOf('</article>', start));
}

async function unusedPort() {
  const socket = createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const { port } = socket.address();
  await new Promise((resolve) => socket.close(resolve));
  return port;
}

async function startDev(t, directory) {
  const port = await unusedPort();
  const child = spawn(process.execPath, [
    'node_modules/astro/bin/astro.mjs', 'dev', '--ignore-lock', '--host', '127.0.0.1', '--port', String(port),
  ], { cwd: directory, env });
  const exited = once(child, 'exit');
  let log = '';
  for (const stream of [child.stdout, child.stderr]) stream.on('data', (chunk) => { log += chunk; });
  t.after(async () => {
    child.kill();
    await exited;
  });
  const origin = `http://127.0.0.1:${port}`;

  async function until(route, check, description) {
    const deadline = Date.now() + 15_000;
    let lastResponse = '';
    do {
      if (child.exitCode !== null) break;
      try {
        const response = await fetch(new URL(route, origin), { signal: AbortSignal.timeout(2500) });
        lastResponse = await response.text();
        if (response.ok && check(lastResponse)) return lastResponse;
      } catch {
        // Astro may still be starting or reloading the content store.
      }
      await delay(130);
    } while (Date.now() < deadline);
    assert.fail(`${description}\n${log}\n${lastResponse.slice(0, 500)}`);
  }

  return { until, log: () => log };
}

test('strict build rejects a dangling project before rendering, then emits only public fixture views and assets', { timeout: 90_000 }, async (t) => {
  const { directory, dispose } = await fixtureWorkspace();
  t.after(dispose);
  const file = path.join(directory, 'src/content/projects/fixture-decisions.md');
  const content = await readFile(file, 'utf8');
  await unlink(file);
  const failed = await npm(directory, 'run', 'build');
  assert.notEqual(failed.status, 0, failed.output);
  assert.match(failed.output, /No matching project "fixture-decisions"/);
  await assert.rejects(readdir(path.join(directory, 'dist')), { code: 'ENOENT' });
  await writeFile(file, content);

  const photo = path.join(directory, 'src/assets/gallery/fixture-workshop-boards.png');
  const photoCopy = photo + '.hold';
  await rename(photo, photoCopy);
  const missingPhoto = await npm(directory, 'run', 'build');
  assert.notEqual(missingPhoto.status, 0, missingPhoto.output);
  assert.match(missingPhoto.output, /fixture-workshop\.md .*photos\[0\]\.src: Image file does not exist/);
  await assert.rejects(readdir(path.join(directory, 'dist')), { code: 'ENOENT' });
  await rename(photoCopy, photo);

  const alumnus = path.join(directory, 'src/content/people/fixture-riley.md');
  const unusedPortrait = 'alumni-unused-portrait.png';
  await copyFile(path.join(directory, 'src/assets/projects/fixture-evidence-flow.png'), path.join(directory, 'src/assets/projects', unusedPortrait));
  await writeFile(alumnus, (await readFile(alumnus, 'utf8')).replace('status: ', [
    'degree: "Example degree, Example University"',
    'graduationYear: 2025',
    `image: {src: "../../assets/projects/${unusedPortrait}", alt: "Unused fixture portrait"}`,
    'status: ',
  ].join('\n')));
  const built = await npm(directory, 'run', 'build');
  assert.equal(built.status, 0, built.output);

  const [home, research, people, gallery, news] = await Promise.all(
    ['', 'research', 'people', 'gallery', 'news'].map((page) => htmlAt(directory, page)),
  );
  assert.match(research, /id="project-fixture-structured"/);
  assert.match(research, /id="project-fixture-archive"/);
  assert.match(research, /id="research-projects"[\s\S]*id="project-fixture-evaluation"[\s\S]*id="research-archive"[\s\S]*id="project-fixture-archive"/);
  assert.match(research, /alt="Three abstract stages connected by lines"/);
  assert.match(research, /Synthetic diagram for the project figure layout\./);
  assert.match(research, /href="[^"]*fixture-evidence-flow[^"]*\.png"[^>]*>View full-size figure/);
  assert.match(research, /href="[^"]*fixture-benchmark-diagram[^"]*\.svg"[^>]*>View full-size figure/);
  assert.match(research, /Riley Stone \(alumni\)/);
  assert.match(research, /A synthetic benchmark for integrating evidence/);
  assert.match(research, /id="project-fixture-structured--output-fixture-evidence-output"/);
  assert.match(research, /id="project-fixture-decisions--output-fixture-evidence-output"/);
  assert.match(people, /id="person-fixture-riley"/);
  assert.equal((people.match(/id="person-fixture-elena"/g) ?? []).length, 1);
  assert.match(articleAt(people, 'person-fixture-elena'), /portrait-fallback/);
  const alumniCard = articleAt(people, 'person-fixture-riley');
  assert.match(alumniCard, /Example degree, Example University · 2025/);
  assert.match(alumniCard, /Lab member 2022–2024/);
  assert.match(alumniCard, /href="\/research\/#project-fixture-structured"/);
  assert.doesNotMatch(alumniCard, /<img|portrait-fallback|person-employment|person-profile-link/);
  assert.match(articleAt(research, 'project-fixture-structured'), /href="\/people\/#person-fixture-riley"[^>]*>Riley Stone \(alumni\)/);
  assert.match(gallery, /id="event-fixture-gallery-only"/);
  assert.match(gallery, /alt="Illustrated display boards in a workshop room"/);
  assert.match(gallery, /A synthetic workshop display used to test gallery captions/);
  assert.match(gallery, /The sample workshop brings a project figure/);
  assert.match(news, /href="\/gallery\/#event-fixture-workshop"/);
  assert.doesNotMatch(articleAt(news, 'news-fixture-release'), /<img/);
  assert.doesNotMatch(news, /id="news-fixture-seminar"|id="news-fixture-gallery-only"/);
  assert.match(home, /Seminar on reproducible experiments/);
  assert.match(home, /href="mailto:lab@example.org">Contact us/);
  assert.doesNotMatch(home, /AI in biomedical science|masino-lab-hero/);
  assert.doesNotMatch(home, /href="\/news\/#news-fixture-seminar"/);
  assert.equal((home.match(/class="card home-news-card"/g) ?? []).length, 6);
  assert.match(home, /<img[^>]*srcset=/);

  const dist = path.join(directory, 'dist');
  const files = await filesUnder(dist);
  assert.ok(files.some((file) => /fixture-workshop-boards.*\.webp$/.test(file)));
  assert.ok(files.some((file) => /fixture-benchmark-diagram.*\.svg$/.test(file)));
  assert.ok(!files.some((file) => file.includes('alumni-unused-portrait')));
  assert.ok(files.every((file) => !/sentinel|tests[\\/]|templates[\\/]|\.map$/.test(file)), files.join('\n'));
  const texts = await Promise.all(files.filter((file) => /\.(html|xml|json|txt|js|css)$/.test(file)).map((file) =>
    readFile(path.join(dist, file), 'utf8'),
  ));
  assert.doesNotMatch(texts.join('\n'), /SENTINEL|sentinel-hidden|sentinel-unused/i);
  const sitemap = await readFile(path.join(dist, 'sitemap-0.xml'), 'utf8');
  for (const route of ['', 'research/', 'people/', 'gallery/', 'news/']) {
    assert.ok(sitemap.includes(`<loc>https://lab.example.org/${route}</loc>`));
  }
  assert.doesNotMatch(sitemap, /404|#|sentinel/i);
});

test('fixture-free build shows the approved homepage, empty records and only intended public assets', { timeout: 55_000 }, async (t) => {
  const { directory, dispose } = await fixtureWorkspace({ populated: false });
  t.after(dispose);
  const built = await npm(directory, 'run', 'build');
  assert.equal(built.status, 0, built.output);
  const expectations = {
    '': /No announcements have been posted/,
    research: /No research projects have been posted/,
    people: /No member profiles have been posted/,
    gallery: /No gallery events have been posted/,
    news: /No announcements have been posted/,
  };
  for (const [page, message] of Object.entries(expectations)) {
    const html = await htmlAt(directory, page);
    assert.match(html, message);
    assert.doesNotMatch(html, /example research lab|fixture-|sentinel|<script/i);
  }
  const dist = path.join(directory, 'dist');
  const files = await filesUnder(dist);
  assert.ok(files.includes('404.html'));
  assert.ok(files.includes('robots.txt'));
  assert.ok(files.includes('sitemap-index.xml'));
  const missing = await readFile(path.join(dist, '404.html'), 'utf8');
  assert.match(missing, /<meta name="robots" content="noindex"/);
  assert.doesNotMatch(missing, /rel="canonical"|property="og:url"/);
  const sitemap = await readFile(path.join(dist, 'sitemap-0.xml'), 'utf8');
  const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(sitemapUrls.sort(), ['', 'gallery/', 'news/', 'people/', 'research/'].map((route) => `https://masinolab.com/${route}`));
  assert.match(await readFile(path.join(dist, 'robots.txt'), 'utf8'), /Sitemap: https:\/\/masinolab\.com\/sitemap-index\.xml/);
  const home = await htmlAt(directory);
  assert.match(home, /rel="canonical" href="https:\/\/masinolab\.com\/"/);
  const headings = [...home.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((match) => match[1]);
  assert.deepEqual(headings, ['Our mission', 'Research directions', 'AI in biomedical science', 'Latest news', 'Collaborate with us']);
  assert.equal((home.match(/class="card theme-card"/g) ?? []).length, 3);
  assert.match(home, /href="mailto:amasino@clemson.edu">Contact us/);
  assert.doesNotMatch(home, /class="card home-news-card"/);
  assert.match(home, /loading="eager"[^>]*fetchpriority="high"|fetchpriority="high"[^>]*loading="eager"/);
  const fullImage = home.match(/href="\/([^"]+\.webp)">View full-size research illustration/)?.[1];
  assert.ok(fullImage && files.includes(fullImage));
  assert.ok(home.includes(`content="https://masinolab.com/${fullImage}"`));
  for (const name of ['network', 'scan-search', 'workflow']) {
    const icon = files.find((file) => file.includes(`${name}.`) && file.endsWith('.svg'));
    assert.ok(icon && home.includes(`src="/${icon}"`));
    assert.match(await readFile(path.join(dist, icon), 'utf8'), /Permission to use, copy, modify/);
  }
  const texts = await Promise.all(files.filter((file) => /\.(html|xml|json|txt|js|css)$/.test(file)).map((file) =>
    readFile(path.join(dist, file), 'utf8'),
  ));
  assert.doesNotMatch(texts.join('\n'), /lab\.example\.org|fictional principal investigator|sentinel|fixture-workshop/i);
  assert.ok(files.every((file) => !/README|SITE_PLAN|CONTENT_MODEL|AGENTS|node_modules|templates|fixtures|CNAME|approved-(hero|logo)|brand-preview|logo-full/i.test(file)));
});

test('one running Astro dev server removes, restores and updates records after ordinary file edits', { timeout: 85_000 }, async (t) => {
  const { directory, dispose } = await fixtureWorkspace();
  try {
    const server = await startDev(t, directory);
    await verifyLiveEdits(server, directory);
  } finally {
    t.after(dispose);
  }
});

async function verifyLiveEdits(server, directory) {
  const projectId = 'fixture-decisions';
  const projectFile = path.join(directory, `src/content/projects/${projectId}.md`);
  const renamedFile = path.join(directory, 'src/content/projects/renamed-decision-project.md');
  const projectText = await readFile(projectFile, 'utf8');
  const projectAnchor = `id="project-${projectId}"`;
  const projectLink = `href="/research/#project-${projectId}"`;
  await server.until('/research/', (html) => html.includes(projectAnchor), 'The initial project did not render');

  await unlink(projectFile);
  await server.until('/research/', (html) => !html.includes(projectAnchor), 'Deleted project is still in the content store');
  await server.until('/people/', (html) => !html.includes(projectLink), 'Deleted project still appears in person links');
  assert.match(server.log(), /projects\[1\].*No matching project "fixture-decisions".*omitted in preview/);
  await writeFile(projectFile, projectText);
  await server.until('/people/', (html) => html.includes(projectLink), 'Restored project is missing from person links');

  const additionalId = 'fixture-new-project';
  const additionalFile = path.join(directory, `src/content/projects/${additionalId}.md`);
  const additional = projectText.replace(projectId, additionalId)
    .replace('Decision policies under uncertainty', 'Added research project')
    .replace('order: 20', 'order: 5');
  const cardOrder = (html) => [...html.matchAll(/<article[^>]*id="project-([a-z0-9-]+)"/g)].map((match) => match[1]);
  await writeFile(additionalFile, additional);
  await server.until('/research/', (html) => cardOrder(html)[0] === additionalId, 'New project did not take its ordered position');

  await writeFile(projectFile, projectText.replace('order: 20', 'order: 1').replace('"active"', '"completed"'));
  await server.until('/research/', (html) => {
    const header = html.slice(html.indexOf(projectAnchor)).split('</header>', 1)[0];
    return cardOrder(html)[0] === projectId && /<span[^>]*class="project-status"[^>]*>\s*Completed\s*<\/span>/.test(header);
  }, 'The completed project did not reorder in the combined portfolio');
  await writeFile(projectFile, projectText.replace('"active"', '"archived"'));
  await server.until('/research/', (html) =>
    html.indexOf(projectAnchor) > html.indexOf('id="research-archive"') && html.includes('id="research-archive"') &&
    html.includes('id="project-fixture-decisions--output-fixture-evidence-output"'),
  'Archiving moved or removed the established project/citation anchors incorrectly');
  await server.until('/people/', (html) => html.includes(projectLink), 'Archiving removed a valid person link');
  await writeFile(projectFile, projectText.replace('published: true', 'published: false'));
  await server.until('/research/', (html) => !html.includes(projectAnchor), 'Unpublished project remained visible');
  await server.until('/people/', (html) => !html.includes(projectLink), 'Unpublished project remained in person links');
  await unlink(additionalFile);
  await server.until('/research/', (html) => !cardOrder(html).includes(additionalId), 'Deleted fixture remained in the grid');

  const renamedTitle = 'Renamed experimental decision policies';
  await writeFile(projectFile, projectText.replace('Decision policies under uncertainty', renamedTitle));
  await rename(projectFile, renamedFile);
  await server.until('/research/', (html) =>
    html.includes(projectAnchor) && html.includes(renamedTitle) && (html.match(/id="project-fixture-decisions"/g) ?? []).length === 1,
  'A file rename or title edit changed project identity');
  await server.until('/people/', (html) => html.includes(projectLink) && html.includes(renamedTitle), 'Person links did not follow the title edit');

  await writeFile(projectFile, projectText.replace('Decision policies under uncertainty', 'Must never overwrite the project'));
  await server.until('/research/', (html) =>
    /Duplicate ID .*fixture-decisions/.test(server.log()) && html.includes(renamedTitle) && !html.includes('Must never overwrite'),
  'A duplicate added while live was not rejected before writing to the store');
  await unlink(projectFile);

  const personFile = path.join(directory, 'src/content/people/fixture-maya.md');
  const alumna = (await readFile(personFile, 'utf8')).replace('status: "current"', 'status: "alumni"\ngraduationYear: 2024');
  await writeFile(personFile, alumna);
  await server.until('/people/', (html) =>
    html.indexOf('id="person-fixture-maya"') > html.indexOf('<h2>Alumni</h2>') &&
    (html.match(/id="person-fixture-maya"/g) ?? []).length === 1,
  'Changing a member to alumni did not move the same person record');
  await server.until('/research/', (html) => html.includes('Maya Patel (alumni)'), 'The project roster did not label the member as alumni');

  const anotherAlumnus = path.join(directory, 'src/content/people/fixture-riley.md');
  const anotherProfile = (await readFile(anotherAlumnus, 'utf8')).replace('status: ', 'graduationYear: 2025\nstatus: ');
  await writeFile(anotherAlumnus, anotherProfile);
  const mayaFirst = (html) => html.indexOf('id="person-fixture-maya"') < html.indexOf('id="person-fixture-riley"');
  await server.until('/people/', (html) => !mayaFirst(html), 'New graduation year did not promote the newer alumnus');
  await writeFile(personFile, alumna.replace('graduationYear: 2024', 'graduationYear: 2026')
    .replace('"fixture-structured"', '"fixture-decisions"'));
  await server.until('/people/', (html) => mayaFirst(html) &&
    articleAt(html, 'person-fixture-maya').includes('Graduated 2026') &&
    articleAt(html, 'person-fixture-maya').includes(projectLink),
  'Edited graduation year and project association did not update the person view');
  await server.until('/research/', (html) =>
    articleAt(html, 'project-fixture-decisions').includes('Maya Patel (alumni)') &&
    !articleAt(html, 'project-fixture-structured').includes('Maya Patel (alumni)'),
  'Updated alumni associations did not refresh both project rosters');

  const newsFile = path.join(directory, 'src/content/news/fixture-workshop.md');
  const workshop = await readFile(newsFile, 'utf8');
  const saveNews = async (source) => {
    // Chokidar throttles changes to the same path for 50 ms. Model separate editor saves.
    await delay(100);
    await writeFile(newsFile, source);
  };
  const month = workshop.replace('"2025-11-18"', '"2025-12"');
  await saveNews(month);
  for (const route of ['/', '/news/', '/gallery/']) {
    await server.until(route, (html) => /<time[^>]*datetime="2025-12"[^>]*>December 2025<\/time>/.test(html),
      `The month-only edit did not update ${route}`);
  }
  await saveNews(month.replace('"2025-12"', '"2025-13"'));
  await server.until('/news/', (html) => /fixture-workshop\.md .*date: Use a valid ISO/.test(server.log()) && html.includes('December 2025'),
    'An invalid month did not report a diagnostic while preserving the last valid entry');
  await saveNews(workshop.replace('showInGallery: true', 'showInGallery: true\nshowOnHome: false'));
  await server.until('/', (html) =>
    html.includes('Example fall research discussion') && !html.includes('Methods workshop and figure session'),
  'The homepage did not fill the newly opened news slot');
  await server.until('/news/', (html) => html.includes('id="news-fixture-workshop"') &&
    /<time[^>]*datetime="2025-11-18"[^>]*>November 18, 2025<\/time>/.test(html),
  'The corrected exact date did not recover the existing archive entry');
  await server.until('/gallery/', (html) => html.includes('id="event-fixture-workshop"'), 'Delisting Home unexpectedly removed the gallery entry');
  await saveNews(workshop.replace('showInGallery: true', 'showInGallery: true\nshowOnHome: false\nshowInNews: false'));
  await server.until('/news/', (html) => !html.includes('id="news-fixture-workshop"'), 'Gallery-only event remained in News');
  await server.until('/research/', (html) => !html.includes('href="/news/#news-fixture-workshop"'), 'Gallery-only event remained in project news');
  await server.until('/gallery/', (html) => html.includes('id="event-fixture-workshop"') && html.includes('The sample workshop brings a project figure'),
    'Gallery-only event or its description disappeared');
}

test('CI and the manually authorized release use identical gates before any Pages artifact', async () => {
  const [ci, deploy] = await Promise.all(['ci', 'deploy'].map(async (name) =>
    parse(await readFile(new URL(`../.github/workflows/${name}.yml`, import.meta.url), 'utf8')),
  ));
  assert.deepEqual(Object.keys(ci.on).sort(), ['pull_request', 'push']);
  assert.deepEqual(ci.on.push.branches, ['astro-redesign']);
  assert.deepEqual(ci.permissions, { contents: 'read' });
  assert.deepEqual(Object.keys(deploy.on), ['workflow_dispatch']);
  assert.match(deploy.jobs.build.if, /refs\/heads\/main/);
  assert.match(deploy.jobs.deploy.if, /refs\/heads\/main/);
  assert.equal(deploy.jobs.deploy.needs, 'build');
  assert.equal(deploy.jobs.deploy.environment.name, 'github-pages');
  const gates = ['npm ci', 'npm run validate', 'npm run check', 'npm run test', 'npm run build'];
  assert.deepEqual(ci.jobs.checks.steps.filter(({ run }) => run).map(({ run }) => run), gates);
  const releaseSteps = deploy.jobs.build.steps;
  assert.deepEqual(releaseSteps.slice(3, -1).map(({ run }) => run), gates);
  assert.match(releaseSteps.at(-1).uses, /^actions\/upload-pages-artifact@/);
  assert.equal(releaseSteps.at(-1).with.path, 'dist/');
  assert.equal(ci.jobs.checks.steps.some(({ uses }) => uses?.includes('pages')), false);
});
