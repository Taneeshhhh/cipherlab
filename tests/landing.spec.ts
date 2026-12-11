import { expect, test, type Page } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer, preview, type PreviewServer, type ViteDevServer } from 'vite';
import { categories, categoryHref, categoryIds, experiments } from '../src/app/experiments';

test('explores real geometry and the prime-field group with keyboard controls', async ({ page }) => {
  await page.goto(`${url}#/ecc`);
  const result = page.getByLabel('Curve result');
  await expect(result).toHaveText('R = (1, -1)');
  await expect(page.getByRole('img', { name: /Real elliptic curve/ })).toBeVisible();
  await page.getByLabel('Operation', { exact: true }).selectOption('double');
  await expect(result).toHaveText('R = (3, -5)');
  await page.getByLabel('Operation', { exact: true }).selectOption('reflect');
  await expect(result).toHaveText('R = (-1, -1)');
  await page.getByLabel('Operation', { exact: true }).selectOption('multiply');
  await expect(result).toHaveText('R = (0.25, 0.875)');
  await page.getByLabel('x for P', { exact: true }).fill('-5');
  await expect(page.getByRole('alert')).toContainText('negative');
  await expect(result).toHaveCount(0);
  await page.getByRole('button', { name: 'Prime field' }).press('Enter');
  await expect(result).toHaveText('R = (10, 6)');
  await expect(page.getByRole('img', { name: /field modulo 17/ })).toBeVisible();
  await page.getByLabel('Point Q', { exact: true }).selectOption('(5, 16)');
  await expect(result).toHaveText('R = ∞');
  await page.getByLabel('Operation', { exact: true }).selectOption('log');
  await expect(result).toHaveText('Find k for R = (9, 16)');
  await page.getByRole('slider', { name: 'Calculation step' }).press('End');
  await expect(page.getByText('Try 5P = (9, 16). Matches the target.')).toBeVisible();
  await page.getByLabel('Coefficient a').fill('0');
  await page.getByLabel('Coefficient b').fill('1');
  await page.getByLabel('Prime p').fill('5');
  await page.getByLabel('Point P', { exact: true }).selectOption('(0, 1)');
  await page.getByLabel('Target for the search').selectOption('(4, 0)');
  await expect(result).toHaveText('No k reaches R = (4, 0)');
  await page.getByRole('slider', { name: 'Calculation step' }).press('End');
  await expect(page.getByText('3P returns to ∞. The cycle repeats without reaching (4, 0).')).toBeVisible();
  await page.getByLabel('Prime p').fill('15');
  await expect(page.getByRole('alert')).toContainText('prime p from 5 to 97');
  await expect(result).toHaveCount(0);
  await page.getByRole('button', { name: 'Reset example' }).click();
  await expect(result).toHaveText('R = (10, 6)');
  await page.getByRole('link', { name: 'ECDH', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Elliptic curve Diffie–Hellman' })).toBeVisible();
});

test('exchanges toy ECDH points and compares fresh Web Crypto P-256 secrets', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.goto(`${url}#/ecdh`);
  await page.getByRole('button', { name: 'Generate public points' }).click();
  await expect(page.getByText('Bob received', { exact: false })).toHaveCount(0);
  await page.getByRole('button', { name: 'Exchange public points' }).click();
  await expect(page.getByText('Bob received A = (9, 16). Alice received B = (0, 6).')).toBeVisible();
  const packet = page.locator('.ecdh-rail span').first();
  await expect(packet).toHaveCSS('animation-name', 'ecdh-transmit');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(packet).toHaveCSS('animation-name', 'none');
  await page.getByRole('button', { name: 'Derive shared point' }).click();
  await expect(page.getByLabel('ECDH result')).toHaveText('Shared point (10, 11)');
  await page.getByLabel('Private scalar a', { exact: true }).fill('19');
  await expect(page.getByLabel('ECDH result')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Generate public points' })).toBeDisabled();
  await page.getByRole('button', { name: 'Compare browser secrets' }).click();
  await expect(page.getByText('Both sides independently derived the same 256 bits.')).toBeVisible();
  expect(errors).toEqual([]);
});

let server: ViteDevServer | PreviewServer;
let url: string;
const production = process.env.CIPHERLAB_TEST_PRODUCTION === '1';
const browserFailures = new WeakMap<Page, string[]>();

// Use a free port in both modes and keep the existing Edge configuration.
test.beforeAll(async () => {
  const local = { host: '127.0.0.1', port: 0 };
  server = production ? await preview({ preview: local, logLevel: 'error' })
    : await createServer({ server: local, logLevel: 'error' });
  try {
    if ('listen' in server) await server.listen();
    const address = server.httpServer?.address();
    if (!address || typeof address === 'string') {
      throw new Error('Vite did not start on a local TCP port.');
    }
    url = `http://127.0.0.1:${address.port}/`;
  } catch (error) {
    await server.close();
    throw error;
  }
});

test.afterAll(async () => {
  await server?.close();
});

test.beforeEach(({ page }) => {
  if (!production) return;
  const failures: string[] = [];
  browserFailures.set(page, failures);
  page.on('pageerror', (error) => failures.push(error.message));
  page.on('console', (entry) => { if (entry.type() === 'error') failures.push(entry.text()); });
  page.on('request', (request) => {
    const destination = new URL(request.url());
    if (destination.origin !== new URL(url).origin) failures.push(`External request to ${destination.origin}`);
    if (request.method() !== 'GET' || request.postData() !== null) failures.push(`Unexpected ${request.method()} request`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400) failures.push(`HTTP ${response.status()} loading ${new URL(response.url()).pathname}`);
  });
});

test.afterEach(({ page }) => {
  if (production) expect(browserFailures.get(page)).toEqual([]);
});

test('every catalog lab supports direct navigation, reload, and all study levels', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 320, height: 720 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const sharedRoutes = ['#/', '#/experiments', '#/learn', '#/glossary', ...categoryIds.map(categoryHref)];
  const knownRoutes = new Set([...sharedRoutes, ...experiments.map(({ href }) => href)]);
  const headings = page.getByRole('main').getByRole('heading', { level: 1 });
  for (const id of categoryIds) {
    await page.goto(`${url}${categoryHref(id)}`);
    await expect(page.getByRole('navigation', { name: 'Experiment categories' })
      .getByRole('link', { name: categories[id], exact: true })).toHaveAttribute('aria-current', 'page');
    const expected = experiments.filter(({ category }) => category === id).map(({ href }) => href).sort();
    const rendered = await page.locator('.catalog-section h3 a').evaluateAll((links) => links.map((link) => link.getAttribute('href')).sort());
    expect(rendered).toEqual(expected);
  }

  for (const experiment of experiments) {
    await test.step(experiment.id, async () => {
      await page.goto(`${url}${experiment.href}`);
      await expect(page).toHaveTitle(`${experiment.title} | CipherLab`);
      await expect(headings).toBeVisible();
      const heading = await headings.innerText();
      await page.reload();
      await expect(page).toHaveTitle(`${experiment.title} | CipherLab`);
      await expect(headings).toHaveText(heading);
      await expect(page).toHaveURL(`${url}${experiment.href}`);
      if (experiment.status !== 'available') {
        await expect(page.locator('.experiment-preview__status')).toContainText(/planned|in development/i);
        await expect(page.getByRole('complementary', { name: 'Beginner guide' })).toHaveCount(0);
        return;
      }

      const guide = page.getByRole('complementary', { name: 'Beginner guide' });
      await expect(guide).toContainText(`Exp. ${experiment.id}`);
      if (experiment.mode === 'simulation') await expect(guide).toContainText('Local simulation');
      await guide.locator('summary').press('Enter');
      const notes = page.getByRole('region', { name: 'Study notes' });
      await expect(notes.getByRole('heading', { name: 'Intuition' })).toBeVisible();
      await notes.locator('summary').filter({ hasText: /^Mathematics$/ }).press('Enter');
      await expect(notes.getByRole('heading', { name: 'Worked example', exact: true })).toBeVisible();
      await notes.locator('summary').filter({ hasText: /^Research$/ }).press('Enter');
      await expect(notes.getByRole('heading', { name: 'Further reading', exact: true })).toBeVisible();
      const related = page.getByRole('region', { name: 'Related experiments' });
      const relatedRoutes = await related.getByRole('link').evaluateAll((links) => links.map((link) => link.getAttribute('href')).sort());
      expect(relatedRoutes).toEqual(experiment.related.map((id) => `#/${id}`).sort());
      const localLinks = await page.locator('main a[href^="#/"]').evaluateAll((links) => links.map((link) => link.getAttribute('href')));
      for (const href of localLinks) expect(knownRoutes.has(href as string), `${experiment.id} links to ${href}`).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    });
  }
});

test('walkthrough values stay off the network and out of persistent browser storage', async ({ page }) => {
  const marker = 'cipherlab-release-local-only-7c91';
  const leaked: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes(marker) || request.postData()?.includes(marker)) leaked.push(request.method());
  });
  await page.goto(`${url}#/hashing`);
  const message = page.getByRole('textbox', { name: 'Message A', exact: true });
  const before = await message.inputValue();
  await message.fill(marker);
  await expect(page.getByLabel('SHA-256 digest A')).toHaveText(createHash('sha256').update(marker).digest('hex'));
  const stored = await page.evaluate((value) => {
    const contents = JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage), document.cookie, location.href]);
    return contents.includes(value);
  }, marker);
  expect(stored).toBe(false);
  await page.reload();
  await expect(message).toHaveValue(before);
  expect(leaked).toEqual([]);
});

test('production keeps lab entry chunks off the landing page', async ({ page }) => {
  test.skip(!production, 'Requires the production asset names.');
  const paths: string[] = [];
  page.on('request', (request) => paths.push(new URL(request.url()).pathname));
  await page.goto(url);
  await expect(page.getByRole('heading', { name: 'Math. Trust. Secrets.' })).toBeVisible();
  expect(paths.some((path) => /Lab-[\w-]+\.js$/.test(path))).toBe(false);
  await page.goto(`${url}#/aes`);
  await expect(page.getByRole('heading', { name: 'AES-128', exact: true })).toBeVisible();
  expect(paths.some((path) => /AesLab-[\w-]+\.js$/.test(path))).toBe(true);
  expect(paths.some((path) => /(?:RsaLab|ImageEncryptionLab)-[\w-]+\.js$/.test(path))).toBe(false);
});

test('computes the current residue while stepping and scrubbing with a keyboard', async ({ page }) => {
  const browserErrors: string[] = [];
  page.on('pageerror', (error) => browserErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') browserErrors.push(message.text());
  });

  await page.goto(url);
  const exponent = page.getByRole('slider', { name: 'Exponent' });
  const currentResidue = page.locator('.residue-node-current text');
  await expect(exponent).toHaveValue('4');
  await expect(currentResidue).toHaveText('13');
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(exponent).toHaveValue('5');
  await expect(exponent).toHaveAttribute('aria-valuetext', '5, residue 5');
  await expect(currentResidue).toHaveText('5');
  await exponent.press('Home');
  await expect(exponent).toHaveValue('0');
  await expect(currentResidue).toHaveText('1');
  await expect(page.getByRole('button', { name: 'Previous step' })).toBeDisabled();
  await exponent.press('End');
  await expect(exponent).toHaveValue('16');
  await expect(currentResidue).toHaveText('1');
  await expect(page.getByRole('button', { name: 'Next step' })).toBeDisabled();
  expect(browserErrors).toEqual([]);
});

test('opens the core labs and keeps focus on the new page', async ({ page }) => {
  await page.goto(url);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();

  await page.getByRole('button', { name: 'Explore experiments' }).click();
  const index = page.getByRole('region', { name: 'Experiments' });
  await expect(index.getByRole('heading', { name: 'Experiments' })).toBeFocused();
  await index.getByRole('link', { name: 'RSA', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'RSA', exact: true })).toBeVisible();
  const notes = page.getByRole('region', { name: 'Study notes' });
  for (const level of ['Intuition', 'Mathematics', 'Research']) {
    await expect(notes.locator('summary').getByText(level, { exact: true })).toBeVisible();
  }
  await notes.locator('summary').getByText('Mathematics', { exact: true }).click();
  await expect(notes.getByText('65', { exact: true })).toBeVisible();
  await notes.locator('summary').getByText('Research', { exact: true }).click();
  await expect(notes.getByRole('link', { name: /RSA-OAEP/ })).toHaveAttribute('href', /rfc8017\.html#section-7\.1$/);

  const navigation = page.getByRole('navigation', { name: 'Laboratories' });
  const openDirectory = navigation.getByRole('button', { name: 'All laboratories' });
  const directory = page.getByRole('dialog', { name: 'All laboratories' });
  for (const name of ['Diffie–Hellman', 'SHA-256']) {
    await openDirectory.press('Enter');
    await directory.getByRole('link', { name, exact: true }).click();
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    await expect(page.getByRole('main')).toBeFocused();
    await openDirectory.press('Enter');
    await expect(directory.getByRole('link', { name, exact: true })).toHaveAttribute('aria-current', 'page');
    await page.keyboard.press('Escape');
    await expect(directory).not.toBeVisible();
    await expect(openDirectory).toBeFocused();
  }
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Diffie–Hellman', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'CipherLab home' }).click();
  await expect(page.getByRole('heading', { name: 'Math. Trust. Secrets.' })).toBeVisible();
});

test('beginners can navigate the path, record progress and open glossary entries', async ({ page }) => {
  await page.goto(url);
  await page.getByRole('link', { name: 'Learn', exact: true }).press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  await expect(page.getByRole('heading', { name: 'Beginner learning path' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Ten learning stages' }).getByRole('heading', { level: 2 })).toHaveCount(10);
  const mark = page.getByRole('button', { name: 'Mark step 1 complete', exact: true });
  await mark.press('Space');
  await expect(page.getByRole('status')).toHaveText('1 of 10 steps complete');
  await page.reload();
  await expect(mark).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('link', { name: 'Look up a term' }).press('Enter');
  await page.getByRole('searchbox', { name: 'Find a term' }).fill('trust anchor');
  await expect(page.getByRole('status')).toHaveText('1 term');
  await page.getByRole('link', { name: 'Public key infrastructure' }).press('Enter');
  await expect(page.getByRole('heading', { name: 'Public key infrastructure' })).toBeVisible();
});

test('the header directory and landing collection expose the same complete catalog', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto(url);
  const collection = page.getByRole('region', { name: 'Experiments' }).locator('.landing-index a');
  const links = async (locator: typeof collection) => locator.evaluateAll((entries) =>
    entries.map((entry) => entry.getAttribute('href')).sort());
  const open = page.getByRole('button', { name: 'All laboratories' });
  await open.press('Enter');
  const directory = page.getByRole('dialog', { name: 'All laboratories' });
  await expect(directory.getByRole('button', { name: 'Close' })).toBeFocused();
  await expect(directory.getByRole('link')).toHaveCount(23);
  expect(await links(directory.getByRole('link'))).toEqual(await links(collection));
  await directory.getByRole('link', { name: 'Rabin cryptosystem' }).press('Enter');
  await expect(directory).not.toBeVisible();
  await expect(page.getByRole('heading', { name: 'Rabin cryptosystem' })).toBeVisible();
  await expect(page.getByRole('main')).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test('new catalog labs run their worked examples and expose inspectable results', async ({ page }) => {
  const openExample = () => page.getByRole('button', { name: 'Load example', exact: true }).click();
  await page.goto(`${url}#/elgamal`);
  await openExample();
  await expect(page.getByLabel('Ciphertext pair')).toHaveText(/8,\s*12/);
  await expect(page.getByLabel('Recovered message')).toHaveText('8');
  await page.getByRole('region', { name: 'Study notes' }).locator('summary').filter({ hasText: /^Mathematics$/ }).click();
  await expect(page.getByRole('heading', { name: 'Pseudocode' })).toBeVisible();
  await page.goto(`${url}#/rabin`);
  await openExample();
  await expect(page.getByLabel('Ciphertext', { exact: true })).toHaveText('15');
  await expect(page.getByLabel('Candidate roots')).toHaveText(/13.*20.*57.*64/);
  await page.goto(`${url}#/image-encryption`);
  await openExample();
  await expect(page.getByText(/Comparison ready/)).toBeVisible();
  await expect(page.getByRole('img', { name: 'ECB ciphertext pixels' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'CBC ciphertext pixels' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Ciphertext mode' }).selectOption('GCM');
  await expect(page.getByRole('img', { name: 'GCM ciphertext pixels' })).toBeVisible();
  await expect(page.getByText('Authentication tag (hex)', { exact: true })).toBeVisible();
  await page.getByRole('slider', { name: 'Pixel block' }).press('End');
  await expect(page.getByLabel('Pixel block')).not.toHaveValue('1');
  const file = page.getByLabel('Choose a local image');
  await file.setInputFiles({ name: 'invalid.txt', mimeType: 'text/plain', buffer: Buffer.from('Not an image') });
  await expect(page.getByRole('alert')).toContainText('Choose a PNG, JPEG, or WebP image');
  const buffer = await readFile(new URL('../public/ecb-pattern.png', import.meta.url));
  await file.setInputFiles({ name: 'local-example.png', mimeType: 'image/png', buffer });
  await expect(page.getByRole('status')).toContainText('Comparison ready. Local image');
  await openExample();
  await expect(page.getByRole('status')).toContainText('Comparison ready. Bundled padlock');
  await expect(file).toHaveValue('');
});

test('lab study levels, prerequisite links and answers support keyboard disclosure', async ({ page }) => {
  await page.goto(`${url}#/rsa`);
  const intro = page.getByRole('complementary', { name: 'Beginner guide' });
  await intro.locator('summary').press('Enter');
  await expect(intro.getByText('Public key', { exact: true })).toBeVisible();
  await intro.getByRole('button', { name: 'Go to study notes' }).press('Enter');
  const notes = page.getByRole('region', { name: 'Study notes' });
  await expect(notes).toBeFocused();
  await expect(notes.getByRole('heading', { name: 'Study notes' })).toHaveAttribute('data-revealed', '');
  await expect(notes.getByRole('heading', { name: 'Pseudocode' })).toHaveCount(0);
  await notes.locator('summary').filter({ hasText: /^Mathematics$/ }).press('Enter');
  await expect(notes.getByRole('heading', { name: 'Pseudocode' })).toBeVisible();
  const worked = notes.getByRole('heading', { name: 'Worked example' });
  await worked.evaluate((heading) => heading.scrollIntoView({ block: 'center' }));
  await expect(worked.locator('..')).toHaveAttribute('data-revealed', '');
  await notes.locator('summary').filter({ hasText: /^Research$/ }).press('Enter');
  await expect(notes.getByRole('heading', { name: 'History and applications' })).toBeVisible();
  await notes.getByText('Reveal answer', { exact: true }).press('Space');
  await expect(notes.getByText('The key that recovers the message, containing the private exponent d.')).toBeVisible();
  await notes.getByRole('link', { name: 'Mathematical foundations' }).press('Enter');
  await expect(page.getByRole('heading', { name: 'Mathematical foundations', exact: true })).toBeVisible();
});

test('catalog search filters an experiment category without changing the route', async ({ page }) => {
  await page.goto(`${url}#/experiments`);
  const search = page.getByRole('searchbox', { name: 'Search experiments' });
  await search.fill('Vigenère');
  await expect(page.getByRole('status')).toHaveText('1 experiment found.');
  await expect(page.getByRole('link', { name: 'Classical cryptography', exact: true }).last()).toBeVisible();
  await expect(page.getByRole('link', { name: 'AES', exact: true }).last()).toHaveCount(0);
  const navigation = page.getByRole('navigation', { name: 'Experiment categories' });
  await navigation.getByRole('link', { name: 'Symmetric cryptography', exact: true }).click();
  await expect(search).toHaveValue('Vigenère');
  await expect(page.getByText('No experiments match this search.')).toBeVisible();
  await navigation.getByRole('link', { name: 'All categories' }).click();
  await expect(page.getByRole('status')).toHaveText('1 experiment found.');
  await search.fill('unmatched phrase');
  await expect(page.getByRole('status')).toHaveText('0 experiments found.');
});

test('mobile search offers a keyboard jump to the matched experiment', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(`${url}#/experiments`);
  const search = page.getByRole('searchbox', { name: 'Search experiments' });
  await search.fill('Vigenere');
  await expect(search).toBeFocused();
  const jump = page.getByRole('button', { name: 'Jump to results' });
  await expect(jump).toBeInViewport();
  await search.press('Tab');
  await expect(jump).toBeFocused();
  await jump.press('Enter');
  const result = page.getByRole('link', { name: 'Classical cryptography', exact: true }).last();
  await expect(result).toBeFocused();
  await expect(result).toBeInViewport();
});

test('unknown experiment links have a recovery page', async ({ page }) => {
  await page.goto(`${url}#/missing-experiment`);
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  await expect(page).toHaveTitle('Page not found | CipherLab');
  await page.getByRole('link', { name: 'Browse experiments' }).press('Enter');
  await expect(page.getByRole('heading', { name: 'Experiment index' })).toBeVisible();
});

test('pause motion is visible on a small phone before scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(url);
  const pause = page.getByRole('button', { name: 'Pause motion' });
  await expect(pause).toBeInViewport({ ratio: 1 });
  await pause.press('Enter');
  await expect(page.locator('.landing')).toHaveAttribute('data-paused', 'true');
});

test('reflows at desktop, tablet, and mobile widths with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [width, height] of [[1440, 900], [768, 1024], [390, 844], [320, 800]]) {
    await page.setViewportSize({ width, height });
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Laboratories' })).toBeVisible();
    await expect(page.getByRole('slider', { name: 'Exponent' })).toBeVisible();
    await expect(page.locator('.hero-atmosphere')).toHaveAttribute('data-phase', 'static');
    await expect(page.locator('.hero-atmosphere')).toHaveAttribute('data-running', 'false');
    await expect(page.locator('.proof-row-reduce p')).toHaveCSS('transform', 'none');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});

test('browses the categorized index and reaches the image lab through the legacy route', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(url);
  await page.getByRole('link', { name: 'Index', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Experiment index', exact: true })).toBeVisible();
  const categories = page.getByRole('navigation', { name: 'Experiment categories' });
  await expect(categories.getByRole('link')).toHaveCount(11);
  await expect(categories.getByRole('link', { name: 'Multimedia security' })).toHaveCount(0);
  await categories.getByRole('link', { name: 'Symmetric cryptography', exact: true }).click();
  await expect(page).toHaveURL(/#\/experiments\/symmetric$/);
  await expect(page.getByRole('main')).toBeFocused();
  await expect(page.getByRole('heading', { name: 'Mathematical foundations' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'AES', exact: true })).toHaveAccessibleDescription('Available');
  await page.getByRole('link', { name: 'AES', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'AES-128', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Block cipher modes' }).click();
  await expect(page.getByRole('heading', { name: 'Block cipher modes', exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'AES-128', exact: true })).toBeVisible();
  await page.goto(`${url}#/experiments/privacy`);
  await expect(page.getByRole('heading', { name: 'Privacy-preserving computing' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.goto(`${url}#/experiments/multimedia`);
  await expect(page.getByRole('heading', { name: 'Symmetric cryptography', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Image encryption comparisons' })).toHaveAccessibleDescription('Available');
  await page.getByRole('link', { name: 'Image encryption comparisons' }).click();
  await expect(page.getByRole('heading', { name: 'Image encryption comparisons' })).toBeVisible();
});

test('the dial advances on its own, obeys the motion toggle, and hands playback to the user', async ({ page }) => {
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(url);
  const dial = page.getByRole('slider', { name: 'Exponent' });
  await expect(page.locator('.landing-hero')).toHaveAttribute('data-in-view', 'true');
  await expect(dial).toHaveValue('4');
  await page.clock.fastForward(2300);
  await expect(dial).toHaveValue('5');
  await page.getByRole('button', { name: 'Pause motion' }).click();
  await page.clock.fastForward(5000);
  await expect(dial).toHaveValue('5');
  await page.getByRole('button', { name: 'Resume motion' }).click();
  await page.clock.fastForward(2300);
  await expect(dial).toHaveValue('6');
  await dial.press('Home');
  await page.locator('h1').click();
  await page.clock.fastForward(5000);
  await expect(dial).toHaveValue('0');
});

test('opening animation leaves the dial live and pauses after scrolling offscreen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(url);

  const atmosphere = page.locator('.hero-atmosphere');
  const ring = page.locator('.orbit-seal-lettering');
  const marquee = page.locator('.marquee-track');
  await expect(atmosphere).toHaveAttribute('data-phase', 'opening');
  await expect(ring).toHaveCSS('animation-play-state', 'running');
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(page.getByRole('slider', { name: 'Exponent' })).toHaveValue('5');
  await expect(atmosphere).toHaveAttribute('data-phase', 'opening');
  await expect(atmosphere).toHaveAttribute('data-phase', 'ambient', { timeout: 4_500 });

  await page.getByRole('button', { name: 'Pause motion' }).click();
  await expect(atmosphere).toHaveAttribute('data-running', 'false');
  await expect(ring).toHaveCSS('animation-play-state', 'paused');
  await expect(marquee).toHaveCSS('animation-play-state', 'paused');
  await page.getByRole('button', { name: 'Resume motion' }).click();
  await expect(atmosphere).toHaveAttribute('data-running', 'true');
  await page.locator('.landing-marquee').scrollIntoViewIfNeeded();
  await expect(marquee).toHaveCSS('animation-play-state', 'running');

  const equation = page.locator('.proof-row-reduce p');
  const beforeScroll = await equation.evaluate((element) => getComputedStyle(element).transform);
  await page.getByRole('button', { name: 'Explore experiments' }).click();
  await expect(atmosphere).toHaveAttribute('data-running', 'false');
  await expect(ring).toHaveCSS('animation-play-state', 'paused');
  await expect(marquee).toHaveCSS('animation-play-state', 'paused');
  await expect(page.getByRole('heading', { name: 'Experiments' })).toBeFocused();
  await expect.poll(() => equation.evaluate((element) => getComputedStyle(element).transform)).not.toBe(beforeScroll);
});

test('the theme follows the system until a manual selection and keeps that choice across routes and reloads', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto(url);
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(root).toHaveCSS('background-color', 'rgb(244, 248, 250)');
  await expect(page.locator('.orbit-seal-lettering')).toHaveCSS('animation-name', 'none');
  await expect(page.locator('.marquee-track')).toHaveCSS('animation-name', 'none');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('button', { name: 'Switch to light theme' }).press('Space');
  await page.getByRole('link', { name: 'Index', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Experiment index' })).toBeVisible();
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#F4F8FA');
  await page.getByRole('button', { name: 'Switch to dark theme' }).press('Enter');
  await expect(root).toHaveCSS('background-color', 'rgb(1, 0, 1)');
});

test('theme changes cross-fade briefly and reduced motion swaps instantly', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'no-preference' });
  await page.goto(url);
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-theme', 'dark');

  await root.evaluate((element) => {
    const observer = new MutationObserver(() => {
      if (!element.classList.contains('theme-transition')) return;
      element.setAttribute('data-observed-theme-duration', getComputedStyle(element).transitionDuration);
      observer.disconnect();
    });
    observer.observe(element, { attributes: true, attributeFilter: ['class'] });
  });
  await page.getByRole('button', { name: 'Switch to light theme' }).press('Enter');
  await expect(root).toHaveAttribute('data-observed-theme-duration', /^0\.28s(?:,\s*0\.28s)*$/);
  await expect(root).not.toHaveClass(/theme-transition/);
  await expect(root).toHaveCSS('background-color', 'rgb(244, 248, 250)');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Switch to dark theme' }).press('Enter');
  await expect(root).toHaveAttribute('data-theme', 'dark');
  expect(await root.evaluate((element) => element.classList.contains('theme-transition'))).toBe(false);
});

test('both palettes retain readable text, focus accents, and control outlines on teaching surfaces', async ({ page }) => {
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await page.goto(`${url}#/ecc`);
    await expect(page.getByRole('heading', { name: 'Elliptic curve cryptography' })).toBeVisible();
    const failures = await page.evaluate(() => {
      const css = getComputedStyle(document.documentElement);
      const luminance = (token: string) => {
        const value = css.getPropertyValue(`--color-${token}`).trim().slice(1);
        const hex = value.length === 3 ? [...value].map((digit) => digit.repeat(2)).join('') : value;
        const rgb = [0, 2, 4].map((index) => Number.parseInt(hex.slice(index, index + 2), 16) / 255);
        const [red, green, blue] = rgb.map((channel) => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
        return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
      };
      return ['ink', 'petrol'].flatMap((surface) => ['paper', 'muted', 'accent', 'error', 'control']
        .filter((token) => {
          const pair = [luminance(surface), luminance(token)];
          const ratio = (Math.max(...pair) + 0.05) / (Math.min(...pair) + 0.05);
          return !(ratio >= (token === 'control' ? 3 : 4.5));
        }).map((token) => `${token} on ${surface}`));
    });
    expect(failures, colorScheme).toEqual([]);
  }
});

test('RSA generates a key, traces numeric encryption and decryption, and invalidates edited inputs', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${url}#/rsa`);
  const generate = page.getByRole('button', { name: 'Generate keys', exact: true });
  const encrypt = page.getByRole('button', { name: 'Encrypt', exact: true });
  const decrypt = page.getByRole('button', { name: 'Decrypt', exact: true });
  await expect(encrypt).toBeDisabled();
  await generate.click();
  await expect(page.getByTestId('rsa-modulus')).toHaveText('3233');
  await expect(page.getByTestId('rsa-totient')).toHaveText('3120');
  await expect(page.getByTestId('rsa-private-exponent')).toHaveText('2753');
  await expect(page.getByRole('list', { name: 'Euclidean algorithm steps' })).toBeVisible();

  await page.getByRole('textbox', { name: 'Plaintext m' }).fill('3233');
  await encrypt.click();
  await expect(page.getByRole('alert')).toContainText('less than the RSA modulus');
  await page.getByRole('textbox', { name: 'Plaintext m' }).fill('65');
  await encrypt.click();
  await expect(page.getByTestId('rsa-ciphertext')).toHaveText('2790');
  await page.getByRole('button', { name: 'Next bit' }).click();
  await expect(page.getByRole('heading', { name: /Step 2 of 5/ })).toBeVisible();
  await decrypt.click();
  await expect(page.getByTestId('rsa-recovered')).toHaveText('65');
  await expect(page.getByRole('heading', { name: 'Decryption trace' })).toBeVisible();

  await page.getByRole('textbox', { name: 'Prime p' }).fill('63');
  await expect(encrypt).toBeDisabled();
  await expect(page.getByTestId('rsa-recovered')).toHaveText('—');
  await generate.click();
  await expect(page.getByRole('alert')).toContainText('distinct prime');
  const invalidPrime = page.getByRole('textbox', { name: 'Prime p' });
  await expect(invalidPrime).toBeFocused();
  await expect(invalidPrime).toHaveAttribute('aria-invalid', 'true');
  await expect(invalidPrime).toHaveAccessibleDescription('p and q must be distinct prime numbers.');
  await expect(page.getByRole('textbox', { name: 'Prime q' })).not.toHaveAttribute('aria-invalid', 'true');
  await invalidPrime.fill('61');
  await expect(invalidPrime).not.toHaveAttribute('aria-invalid');
  await page.getByLabel('Example preset').selectOption({ label: 'Smaller numbers' });
  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(page.getByTestId('rsa-modulus')).toHaveText('187');
  await expect(page.getByTestId('rsa-ciphertext')).toHaveText(/^\d+$/);
  await expect(page.getByTestId('rsa-recovered')).toHaveText('42');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Prime p' })).toHaveValue('61');
  await expect(encrypt).toBeDisabled();
});

test('Diffie–Hellman sends only public values and derives each side separately', async ({ page }) => {
  await page.goto(`${url}#/diffie-hellman`);
  const channel = page.getByRole('region', { name: 'Public channel' });
  const calculate = page.getByRole('button', { name: 'Calculate public values' });
  const exchange = page.getByRole('button', { name: 'Exchange public values' });
  const derive = page.getByRole('button', { name: 'Derive shared secrets' });
  await expect(exchange).toBeDisabled();
  await calculate.click();
  await expect(page.getByLabel('Alice public value', { exact: true })).toHaveText('8');
  await expect(page.getByLabel('Bob public value', { exact: true })).toHaveText('19');
  await expect(channel.getByText('A = 8', { exact: true })).toHaveCount(0);
  await exchange.click();
  await expect(channel).toHaveAttribute('data-exchange-stage', 'exchanged');
  await expect(channel.getByText('A = 8', { exact: true })).toBeVisible();
  await expect(channel.getByText('B = 19', { exact: true })).toBeVisible();
  await expect(channel.getByText('Private', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('Alice shared secret', { exact: true })).toHaveCount(0);

  await derive.click();
  await expect(page.getByLabel('Alice shared secret', { exact: true })).toHaveText('2');
  await expect(page.getByLabel('Bob shared secret', { exact: true })).toHaveText('2');
  await page.getByText('Alice derives the private shared secret', { exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Why authentication matters' })).toBeVisible();

  await page.getByRole('textbox', { name: 'Generator g' }).fill('4');
  await expect(page.getByLabel('Alice shared secret', { exact: true })).toHaveCount(0);
  await expect(exchange).toBeDisabled();
  await calculate.click();
  await expect(page.getByRole('alert')).toContainText('full multiplicative group');
});

test('SHA-256 updates live digests and supports pointer, keyboard, and mobile bit inspection', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${url}#/hashing`);
  const digestA = page.getByLabel('SHA-256 digest A', { exact: true });
  await expect(digestA).toHaveText('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  await expect(page.getByText('Hamming distance · 48.44% changed')).toBeVisible();
  const matrix = page.getByRole('group', { name: '256-bit comparison' });
  await expect(matrix.getByRole('button')).toHaveCount(256);
  await matrix.getByRole('button', { name: /^Bit 1,/ }).click();
  await expect(page.getByTestId('hash-xor')).toContainText('1 ⊕ 0 = 1');
  await page.keyboard.press('ArrowRight');
  await expect(matrix.getByRole('button', { name: /^Bit 2,/ })).toBeFocused();
  await page.getByRole('slider', { name: 'Bit position' }).press('End');
  await expect(matrix.getByRole('button', { name: /^Bit 256,/ })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('textbox', { name: 'Message A', exact: true }).fill('');
  await expect(digestA).toHaveText('e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  await page.getByRole('button', { name: 'Match messages' }).click();
  await expect(page.getByText('Hamming distance · 0.00% changed')).toBeVisible();
  await page.getByRole('button', { name: 'Load one-bit example' }).click();
  await expect(page.getByText('Hamming distance · 48.44% changed')).toBeVisible();
});

test('SHA-256 hashes exact flipped bytes and separates input and digest differences', async ({ page }) => {
  await page.goto(`${url}#/hashing`);
  await page.getByLabel('Message A', { exact: true }).fill('è');
  await page.getByRole('button', { name: 'Flip an input bit' }).click();
  const bit = page.getByRole('slider', { name: 'Input bit to flip' });
  await bit.press('Home');
  for (let step = 0; step < 8; step++) await bit.press('ArrowRight');
  await expect(page.getByText('10101000 → 00101000')).toBeVisible();
  await expect(page.getByText('Input distance · 1 of 16 bits changed')).toBeVisible();
  const digest = page.getByLabel('SHA-256 digest B');
  await expect(digest).toHaveText(/^[a-f0-9]{64}$/);
  await page.getByRole('button', { name: 'Binary digest B' }).click();
  await expect(digest).toHaveText(/^(?:[01]{8} ){31}[01]{8}$/);
  await page.getByRole('button', { name: 'Match messages' }).click();
  await expect(page.getByText('Input distance · 0 of 16 bits changed')).toBeVisible();
  await expect(page.getByText('Hamming distance · 0.00% changed')).toBeVisible();
});

test('HMAC verifies an original message and rejects a modified copy with the same tag', async ({ page }) => {
  await page.goto(`${url}#/hmac`);
  await expect(page.getByRole('button', { name: 'Verify tag' })).toBeDisabled();
  await page.getByRole('button', { name: 'Generate shared key' }).click();
  await page.getByRole('button', { name: 'Compute tag' }).click();
  await expect(page.getByText('32 tag bytes')).toBeVisible();
  await page.getByRole('button', { name: 'Verify tag' }).click();
  const verdict = page.getByRole('status', { name: 'Verification result' });
  await expect(verdict).toContainText('Verification passed.');
  await page.getByRole('button', { name: 'Modify received message' }).click();
  await page.getByRole('button', { name: 'Verify tag' }).click();
  await expect(verdict).toContainText('Verification failed.');
  await page.getByRole('button', { name: 'Restore original message' }).click();
  await page.getByRole('button', { name: 'Verify tag' }).click();
  await expect(verdict).toContainText('Verification passed.');
});

test('RSA-PSS and ECDSA generate fresh keys and reject edited signed messages', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(`${url}#/digital-signatures`);
  for (const [scheme, size] of [['RSA-PSS', 256], ['ECDSA', 64]] as const) {
    await page.getByRole('button', { name: scheme, exact: true }).click();
    await expect(page.getByRole('button', { name: 'Sign message' })).toBeDisabled();
    await page.getByRole('button', { name: 'Generate example key pair' }).click();
    await expect(page.getByText('Public key fingerprint · SHA-256 of SPKI')).toBeVisible();
    await page.getByRole('button', { name: 'Sign message' }).click();
    await expect(page.getByText(`${size} signature bytes`)).toBeVisible();
    if (scheme === 'ECDSA') {
      await page.getByText('Inspect signature bytes').click();
      await expect(page.getByText('r · 32 bytes')).toBeVisible();
      await expect(page.getByText('s · 32 bytes')).toBeVisible();
    }
    const verdict = page.getByRole('status', { name: 'Verification result' });
    await page.getByRole('button', { name: 'Verify signature' }).click();
    await expect(verdict).toContainText('Verification passed.');
    const original = await page.getByLabel('Received message').inputValue();
    await page.getByRole('button', { name: 'Tamper in transit' }).click();
    await expect(page.getByLabel('Received message')).toHaveValue(original + '!');
    await expect(verdict).toHaveAttribute('data-valid', 'false');
    await page.getByLabel('Received message').fill('Changed after signing.');
    await page.getByRole('button', { name: 'Verify signature' }).click();
    await expect(verdict).toContainText('Verification failed.');
  }
  expect(errors).toEqual([]);
});

test('calculation focus and playback follow the active Euclidean divisor with reduced motion', async ({ page }) => {
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${url}#/prime-numbers`);
  await page.getByRole('combobox', { name: 'Exercise' }).selectOption('euclid');
  const viewer = page.getByRole('group', { name: 'Calculation walkthrough' });
  const step = viewer.getByRole('slider');
  const activeRow = viewer.locator('.workbench-ladder li[data-active="true"]');
  const play = viewer.getByRole('button', { name: 'Auto-play steps' });
  await step.press('ArrowRight');
  await expect(step).toHaveValue('2');
  await expect(activeRow).toHaveText('10');
  await play.press('ArrowLeft');
  await expect(step).toHaveValue('1');
  await expect(activeRow).toHaveText('46');
  await play.click();
  await expect(play).toHaveAttribute('aria-pressed', 'true');
  await page.clock.fastForward(1300);
  await expect(step).toHaveValue('2');
  await play.click();
  await page.clock.fastForward(2400);
  await expect(step).toHaveValue('2');
  await expect(viewer.locator('.lab-step-entry')).toHaveCSS('animation-name', 'none');
});

test('protocol playback advances, pauses and resets while challenge scenarios change the verdict', async ({ page }) => {
  await page.goto(`${url}#/challenge-response`);
  const player = page.getByRole('region', { name: 'Message sequence' });
  const current = player.getByRole('status');
  await expect(current).toHaveText('Step 1 of 3 · Issue challenge');
  await page.clock.install();
  await player.getByRole('combobox', { name: /Speed/ }).selectOption('2');
  await player.getByRole('button', { name: 'Play', exact: true }).click();
  await page.clock.fastForward(1300);
  await expect(current).toHaveText('Step 2 of 3 · Return MAC');
  await player.getByRole('button', { name: 'Pause' }).click();
  await page.clock.fastForward(4000);
  await expect(current).toHaveText('Step 2 of 3 · Return MAC');
  await player.getByRole('button', { name: 'Next step' }).click();
  await expect(player.getByText('Accept once')).toBeVisible();
  await player.getByRole('button', { name: 'Previous step' }).click();
  await expect(current).toHaveText('Step 2 of 3 · Return MAC');
  await player.getByRole('button', { name: 'Reset' }).click();
  await expect(current).toHaveText('Step 1 of 3 · Issue challenge');
  await page.getByLabel('Proof method').selectOption('signature');
  await page.getByLabel('Scenario').selectOption('old-response');
  await player.getByRole('button', { name: 'Return signature' }).press('Enter');
  await expect(player.getByText('Signature made with the private key')).toBeVisible();
  await player.getByRole('button', { name: 'Check proof and freshness' }).press('Enter');
  await expect(player.getByText('The proof belongs to a different challenge.')).toBeVisible();
});

test('protocol playback holds its step offscreen and resumes when visible', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install();
  await page.goto(`${url}#/tls`);
  const player = page.getByRole('region', { name: 'Message sequence' });
  const play = player.getByRole('button', { name: 'Play', exact: true });
  await play.click();
  await page.locator('footer').evaluate((footer) => footer.scrollIntoView());
  await expect(player).not.toBeInViewport();
  await page.clock.fastForward(3_000);
  await expect(player.getByRole('status')).toContainText('Step 1');
  await player.getByRole('button', { name: 'Pause' }).scrollIntoViewIfNeeded();
  await expect(player).toBeInViewport();
  await expect(player.getByRole('status')).toContainText('Step 2');
  const notes = page.getByRole('region', { name: 'Study notes' });
  await notes.getByText('Research', { exact: true }).click();
  await expect(notes.getByRole('link', { name: 'RFC 9846 · Key schedule' })).toHaveAttribute('href', /rfc9846\.html#section-7\.1$/);
});

test('PKI distinguishes trusted, expired, mismatched, untrusted and revoked certificate paths', async ({ page }) => {
  await page.goto(`${url}#/pki`);
  const player = page.getByRole('region', { name: 'Message sequence' });
  await player.getByRole('button', { name: 'Request certificate (CSR)' }).click();
  await expect(player.getByText('Archive service private key')).toBeVisible();
  for (const [scenario, result] of [
    ['trusted', 'Accepted'], ['expired', 'Failed checks include validity period'],
    ['mismatched', 'Failed checks include hostname'], ['untrusted', 'Failed checks include trust anchor'],
    ['revoked', 'Failed checks include revocation status'],
  ]) {
    await page.getByLabel('Scenario').selectOption(scenario);
    await player.getByRole('button', { name: 'Evaluate certificate path' }).click();
    await expect(player.getByText(result, { exact: scenario === 'trusted' })).toBeVisible();
  }
});

test('Kerberos separates access policy and TLS stops the handshake on untrusted certificates', async ({ page }) => {
  await page.goto(`${url}#/kerberos`);
  const player = page.getByRole('region', { name: 'Message sequence' });
  await player.getByRole('button', { name: 'TGS-REP', exact: true }).click();
  await expect(player.getByText(/session key protected with the application server/)).toBeVisible();
  await page.getByLabel('Scenario').selectOption('denied');
  await player.getByRole('button', { name: 'Apply access policy' }).click();
  await expect(player.getByText('Principal verified')).toBeVisible();
  await expect(player.getByText('Deny reading-room access')).toBeVisible();
  await page.getByLabel('Scenario').selectOption('repeated');
  await player.getByRole('button', { name: 'Reject authentication' }).click();
  await expect(player.getByText(/replay cache has already seen/)).toBeVisible();

  await page.goto(`${url}#/tls`);
  await player.getByRole('button', { name: 'CertificateVerify' }).click();
  await expect(player.getByText('ECDSA with the server’s certified signing key')).toBeVisible();
  const arrow = player.locator('.sequence-row[aria-current] .sequence-signal line');
  await expect(arrow).toHaveCSS('animation-name', 'sequence-transmit');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(arrow).toHaveCSS('animation-name', 'none');
  await player.getByRole('button', { name: 'Derive application keys' }).click();
  await expect(player.getByText('SHA-256 transcript through Server Finished')).toBeVisible();
  await player.getByRole('button', { name: 'Application data' }).click();
  await expect(player.getByText('AES-128-GCM authenticated encryption')).toBeVisible();
  await page.getByLabel('Scenario').selectOption('untrusted');
  await expect(player.getByRole('button', { name: 'Application data' })).toHaveCount(0);
  await player.getByRole('button', { name: 'Abort handshake' }).click();
  await expect(player.getByText('unknown_ca')).toBeVisible();
});

test('Paillier evaluates real ciphertext and Shamir reconstructs only with enough shares', async ({ page }) => {
  await page.goto(`${url}#/encrypted-computation`);
  await page.getByRole('button', { name: 'Generate example keys' }).click();
  await page.getByLabel('Plaintext A').fill('75');
  await page.getByLabel('Plaintext B').fill('7');
  await page.getByRole('button', { name: 'Encrypt values' }).click();
  await expect(page.getByLabel('Ciphertext A')).toHaveText(/^\d+$/);
  await page.getByRole('button', { name: 'Add encrypted values' }).click();
  await expect(page.getByLabel('Combined ciphertext')).toHaveText(/^\d+$/);
  await page.getByRole('button', { name: 'Decrypt total' }).click();
  await expect(page.getByLabel('Decrypted sum')).toHaveText('5');
  await expect(page.getByText('Matches expected (75 + 7) mod 77 = 5.')).toBeVisible();
  await page.getByLabel('Plaintext A').fill('77');
  await page.getByRole('button', { name: 'Encrypt values' }).click();
  await expect(page.getByRole('alert')).toContainText('Plaintext');
  await page.goto(`${url}#/secret-sharing`);
  await page.getByRole('button', { name: 'Split secret' }).click();
  await page.getByRole('checkbox', { name: /Share 2/ }).check();
  await page.getByRole('checkbox', { name: /Share 4/ }).check();
  await expect(page.getByRole('button', { name: 'Recover secret' })).toBeDisabled();
  await page.getByRole('checkbox', { name: /Share 5/ }).check();
  await page.getByRole('button', { name: 'Recover secret' }).click();
  await expect(page.getByLabel('Recovered secret')).toHaveText('42');
});

test('conceptual advanced labs label and respond to circuit, lattice and proof interactions', async ({ page }) => {
  await page.goto(`${url}#/homomorphic-encryption`);
  await page.getByRole('combobox', { name: /Circuit/ }).selectOption('square');
  await expect(page.getByText('Multiplicative depth · 2')).toBeVisible();
  for (const name of ['Model encryption', 'Model evaluation', 'Show plaintext reference']) await page.getByRole('button', { name }).click();
  await expect(page.getByLabel('Plaintext reference')).toHaveText('36');
  const notes = page.getByRole('region', { name: 'Study notes' });
  await notes.getByText('Research', { exact: true }).click();
  await expect(notes.getByText(/Leveled schemes let you choose parameters/)).toBeVisible();
  await expect(notes.getByText(/Fully homomorphic schemes support circuits of arbitrary depth/)).toBeVisible();
  await page.goto(`${url}#/post-quantum`);
  await page.getByRole('slider', { name: 'Horizontal offset' }).press('End');
  await expect(page.getByText('(2, 1) + (3, 0) = (5, 1)')).toBeVisible();
  await page.getByRole('button', { name: 'Decapsulate', exact: true }).click();
  await expect(page.getByText('Ciphertext and private decapsulation key')).toBeVisible();
  await page.goto(`${url}#/zero-knowledge`);
  await page.getByRole('combobox', { name: /Prover’s example/ }).selectOption('invalid');
  await page.getByRole('button', { name: 'Commit new round' }).click();
  await page.getByRole('button', { name: 'Open C–D' }).click();
  await expect(page.getByRole('status')).toContainText('This edge fails.');
  await expect(page.locator('.zk-node[data-revealed="true"]')).toHaveCount(2);
});

test('foundations traces all nine exercises and updates diagrams from input', async ({ page }) => {
  await page.goto(`${url}#/prime-numbers`);
  const exercise = page.getByLabel('Exercise', { exact: true });
  const result = page.getByLabel('Calculation result', { exact: true });
  await expect(result).toHaveText('360 = 2 × 2 × 2 × 3 × 3 × 5');
  await page.getByRole('button', { name: '13, prime', exact: true }).click();
  await expect(result).toHaveText('13 is prime');

  for (const [lesson, expected] of [
    ['euclid', 'gcd(240, 46) = 2'],
    ['clock', '(9 + (5)) mod 12 = 2'],
    ['inverse', '(17)⁻¹ mod 43 = 38'],
    ['power', '(3)^13 mod 17 = 12'],
    ['circle', '(2 × 4) mod 17 = 8'],
    ['totient', 'φ(36) = 12'],
    ['crt', 'x ≡ 8 (mod 15)'],
    ['field', '6 ÷ 3 = 2 in F_7'],
  ]) {
    await exercise.selectOption(lesson);
    await expect(result).toHaveText(expected);
    if (lesson === 'euclid') await expect(page.getByRole('meter', { name: 'Remainder 0', exact: true })).toHaveAttribute('value', '240');
    await expect(page.getByRole('button', { name: 'Next step' })).toBeEnabled();
    await page.getByRole('button', { name: 'Next step' }).click();
    await expect(page.getByText(/^Step 2 of/)).toBeVisible();
  }
  await page.getByLabel('Second operand b').fill('0');
  await expect(page.getByRole('alert')).toContainText('Zero has no multiplicative inverse');
  await expect(result).toHaveCount(0);

  await exercise.selectOption('clock');
  await page.getByRole('textbox', { name: 'Signed offset', exact: true }).fill('-10');
  await expect(result).toHaveText('(9 + (-10)) mod 12 = 11');
  await expect(page.getByRole('img', { name: 'Start 9 · signed offset -10 · finish 11' })).toBeVisible();
  const modern = page.getByRole('region', { name: 'Apply the mathematics' });
  await modern.getByRole('link', { name: 'Diffie–Hellman' }).click();
  await expect(page.getByRole('heading', { name: 'Diffie–Hellman', exact: true })).toBeVisible();
});

test('the Caesar beginner exercise guides a complete round trip', async ({ page }) => {
  await page.goto(`${url}#/caesar`);
  const guide = page.getByRole('complementary', { name: 'Beginner guide' });
  await guide.getByText('Start here').click();
  await expect(guide.getByText(/Choose Use output as input to decrypt D and recover A/)).toBeVisible();
  await page.getByRole('textbox', { name: 'Plaintext', exact: true }).fill('A');
  await page.getByRole('textbox', { name: 'Shift', exact: true }).fill('3');
  await expect(page.getByLabel('Ciphertext result')).toHaveText('D');
  await page.getByRole('button', { name: 'Use output as input' }).press('Enter');
  await expect(page.getByLabel('Plaintext result')).toHaveText('A');
});

test('classical workbench runs all six examples in both directions and validates edits', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${url}#/caesar`);
  const cipher = page.getByLabel('Cipher', { exact: true });
  await expect(page.getByText('Historical teaching ciphers. Unsuitable for modern security.')).toBeVisible();
  for (const [mode, encoded, decoded] of [
    ['caesar', 'KHOOR', 'HELLO'],
    ['affine', 'IHHWVCSWFRCP', 'AFFINECIPHER'],
    ['vigenere', 'LXFOPVEFRNHR', 'ATTACKATDAWN'],
    ['playfair', 'BMODZBXDNABEKUDMUIXMMOUVIF', 'HIDETHEGOLDINTHETREXESTUMP'],
    ['hill', 'HIAT', 'HELP'],
    ['rail-fence', 'WECRLTEERDSOEEFEAOCAIVDEN', 'WEAREDISCOVEREDFLEEATONCE'],
  ]) {
    await cipher.selectOption(mode);
    await expect(page.getByLabel('Ciphertext result', { exact: true })).toHaveText(encoded);
    await page.getByRole('button', { name: 'Use output as input' }).click();
    await expect(page.getByLabel('Plaintext result', { exact: true })).toHaveText(decoded);
  }
  await expect(page.getByRole('table', { name: /Zigzag route/ })).toBeVisible();
  await cipher.selectOption('affine');
  await page.getByLabel('Multiplier a').fill('2');
  await expect(page.getByRole('alert')).toContainText('coprime to 26');
  await page.getByRole('button', { name: 'Load example' }).click();
  await page.getByLabel('Plaintext', { exact: true }).fill('A');
  await expect(page.getByLabel('Ciphertext result', { exact: true })).toHaveText('I');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('AES round inspector exposes FIPS states, final-round omission, and expanded keys', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${url}#/aes`);
  const output = page.getByLabel('AES-128 ciphertext', { exact: true });
  await expect(output).toHaveText('69c4e0d86a7b0430d8cdb78070b4c55a');
  await page.getByLabel('Round', { exact: true }).selectOption('1');
  await expect(page.getByRole('button', { name: 'State row 1, column 1, 63', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'ShiftRows', exact: true }).click();
  await expect(page.getByRole('button', { name: 'State row 2, column 1, 53', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'MixColumns', exact: true }).click();
  await expect(page.getByRole('button', { name: 'State row 1, column 1, 5f', exact: true })).toBeVisible();
  await expect(page.getByLabel('Expanded round key bytes', { exact: true })).toHaveText('d6aa74fdd2af72fadaa678f1d6ab76fe');
  await page.getByLabel('Round', { exact: true }).selectOption('10');
  await expect(page.getByRole('button', { name: 'MixColumns', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Load NIST example' }).click();
  await expect(page.getByLabel('Round', { exact: true })).toHaveValue('0');
  await page.getByLabel('Input block (hex)', { exact: true }).fill('0');
  await expect(page.getByRole('alert')).toContainText('complete hexadecimal bytes');
  await page.getByRole('button', { name: 'Load NIST example' }).click();
  await expect(output).toHaveText('69c4e0d86a7b0430d8cdb78070b4c55a');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('mode inspector shows ECB equality, CBC chaining, counters, and GCM tag verification', async ({ page }) => {
  await page.goto(`${url}#/block-modes`);
  const mode = page.getByLabel('Mode', { exact: true });
  const encrypt = page.getByRole('button', { name: 'Encrypt blocks', exact: true });
  const ciphertext = page.getByLabel('Mode ciphertext', { exact: true });
  await page.getByLabel('Plaintext (hex)', { exact: true }).fill('invalid');
  await page.getByRole('button', { name: 'Load example' }).click();
  await expect(ciphertext).toHaveText('3ad77bb40d7a3660a89ecaf32466ef97'.repeat(2));
  await mode.selectOption('CBC');
  await encrypt.click();
  await expect(ciphertext).toContainText('7649abac8119b246cee98e9b12e9197d');
  await page.getByLabel('Inspect block', { exact: true }).selectOption('1');
  await expect(page.getByText('Previous ciphertext, block 1', { exact: true })).toBeVisible();
  await mode.selectOption('CTR');
  await encrypt.click();
  await page.getByLabel('Inspect block', { exact: true }).selectOption('1');
  await expect(page.getByText('fcfdff00', { exact: true })).toBeVisible();
  await mode.selectOption('GCM');
  await page.getByLabel('Plaintext (hex)', { exact: true }).fill('00'.repeat(16));
  await page.getByLabel('AES-128 key (hex)', { exact: true }).fill('00'.repeat(16));
  await page.getByLabel('Nonce (hex)', { exact: true }).fill('00'.repeat(12));
  await encrypt.click();
  await expect(page.getByLabel('GCM authentication tag', { exact: true })).toHaveText('ab6e47d42cec13bdf53a67b21257bddf');
  await page.getByRole('button', { name: 'Verify original tag' }).click();
  await expect(page.getByText('Original tag accepted by Web Crypto.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Verify modified tag' }).click();
  await expect(page.getByText('Modified tag rejected by Web Crypto.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Compare image encryption' }).click();
  await expect(page.getByRole('img', { name: /ECB ciphertext pixels/ })).toHaveAttribute('src', /^data:image\/png/);
  await expect(page.getByRole('img', { name: /CBC ciphertext pixels/ })).toHaveAttribute('src', /^data:image\/png/);
});
