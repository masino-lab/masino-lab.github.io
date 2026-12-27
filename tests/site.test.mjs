import assert from 'node:assert/strict';
import { execFile, spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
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
  const built = await npm(directory, 'run', 'build');
  assert.equal(built.status, 0, built.output);

  const [home, research, people, gallery, news] = await Promise.all(
    ['', 'research', 'people', 'gallery', 'news'].map((page) => htmlAt(directory, page)),
  );
  assert.match(research, /id="project-fixture-structured"/);
  assert.match(research, /id="project-fixture-archive"/);
  assert.match(research, /Riley Stone \(alumni\)/);
  assert.match(research, /A synthetic benchmark for integrating evidence/);
  assert.match(research, /id="project-fixture-structured--output-fixture-evidence-output"/);
  assert.match(research, /id="project-fixture-decisions--output-fixture-evidence-output"/);
  assert.match(people, /id="person-fixture-riley"/);
  assert.match(gallery, /id="event-fixture-gallery-only"/);
  assert.match(gallery, /alt="Illustrated display boards in a workshop room"/);
  assert.match(gallery, /A synthetic workshop display used to test gallery captions/);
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
  const home = await htmlAt(directory);
  const headings = [...home.matchAll(/<h2[^>]*>([^<]+)<\/h2>/g)].map((match) => match[1]);
  assert.deepEqual(headings, ['Our mission', 'Research directions', 'AI in biomedical science', 'Latest news', 'Collaborate with us']);
  assert.equal((home.match(/class="card theme-card"/g) ?? []).length, 3);
  assert.doesNotMatch(home, /mailto:|class="card home-news-card"/);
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
  await writeFile(personFile, (await readFile(personFile, 'utf8')).replace('status: "current"', 'status: "alumni"'));
  await server.until('/people/', (html) =>
    html.indexOf('id="person-fixture-maya"') > html.indexOf('<h2>Alumni</h2>') &&
    (html.match(/id="person-fixture-maya"/g) ?? []).length === 1,
  'Changing a member to alumni did not move the same person record');
  await server.until('/research/', (html) => html.includes('Maya Patel (alumni)'), 'The project roster did not label the member as alumni');

  const newsFile = path.join(directory, 'src/content/news/fixture-workshop.md');
  await writeFile(newsFile, (await readFile(newsFile, 'utf8')).replace('showInGallery: true', 'showInGallery: true\nshowOnHome: false'));
  await server.until('/', (html) =>
    html.includes('Example fall research discussion') && !html.includes('Methods workshop and figure session'),
  'The homepage did not fill the newly opened news slot');
  await server.until('/news/', (html) => html.includes('id="news-fixture-workshop"'), 'Delisting Home unexpectedly removed the news archive entry');
  await server.until('/gallery/', (html) => html.includes('id="event-fixture-workshop"'), 'Delisting Home unexpectedly removed the gallery entry');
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
