import { expect, test } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';

let server: ViteDevServer;
let url: string;

// Start Vite on a free port without changing the repository's Edge configuration.
test.beforeAll(async () => {
  server = await createServer({ server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
  try {
    await server.listen();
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

test('opens all experimental previews and keeps focus on the new page', async ({ page }) => {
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

  const navigation = page.getByRole('navigation', { name: 'Laboratories' });
  for (const name of ['Diffie–Hellman', 'SHA-256']) {
    await navigation.getByRole('link', { name, exact: true }).click();
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    await expect(page.getByText('This laboratory is in development.')).toBeVisible();
    await expect(page.getByRole('main')).toBeFocused();
    await expect(navigation.getByRole('link', { name, exact: true })).toHaveAttribute('aria-current', 'page');
  }
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Diffie–Hellman', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Back to CipherLab' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Cryptography');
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

test('opening animation leaves the dial live and pauses after scrolling offscreen', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(url);

  const atmosphere = page.locator('.hero-atmosphere');
  await expect(atmosphere).toHaveAttribute('data-phase', 'opening');
  await page.getByRole('button', { name: 'Next step' }).click();
  await expect(page.getByRole('slider', { name: 'Exponent' })).toHaveValue('5');
  await expect(atmosphere).toHaveAttribute('data-phase', 'opening');
  await expect(atmosphere).toHaveAttribute('data-phase', 'ambient', { timeout: 4_500 });

  await page.getByRole('button', { name: 'Pause motion' }).click();
  await expect(atmosphere).toHaveAttribute('data-running', 'false');
  await page.getByRole('button', { name: 'Resume motion' }).click();
  await expect(atmosphere).toHaveAttribute('data-running', 'true');

  const equation = page.locator('.proof-row-reduce p');
  const beforeScroll = await equation.evaluate((element) => getComputedStyle(element).transform);
  await page.getByRole('button', { name: 'Explore experiments' }).click();
  await expect(atmosphere).toHaveAttribute('data-running', 'false');
  await expect(page.getByRole('heading', { name: 'Experiments' })).toBeFocused();
  await expect.poll(() => equation.evaluate((element) => getComputedStyle(element).transform)).not.toBe(beforeScroll);
});
