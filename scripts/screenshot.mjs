import { chromium } from '@playwright/test';

const [url, output = 'screenshot.png'] = process.argv.slice(2);
if (!url) {
  console.error('Usage: npm run screenshot -- <url> [output.png]');
  process.exit(1);
}

const browser = await chromium.launch({ channel: 'msedge' });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(url);
  await page.screenshot({ path: output, fullPage: true });
  console.log(output);
} finally {
  await browser.close();
}
