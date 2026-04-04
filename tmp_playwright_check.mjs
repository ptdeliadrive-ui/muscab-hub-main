import { chromium } from 'playwright';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const logs = [];
  page.on('console', msg => logs.push({ type: msg.type(), text: msg.text() }));
  page.on('pageerror', error => logs.push({ type: 'pageerror', text: error.message, stack: error.stack }));
  page.on('requestfailed', request => logs.push({ type: 'requestfailed', url: request.url(), status: request.failure()?.errorText || 'failed' }));

  const url = 'https://muscab-hub-main.vercel.app';
  await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
  const title = await page.title();
  console.log('URL:', url);
  console.log('TITLE:', title);
  console.log('LOGS:');
  for (const log of logs) {
    console.log(JSON.stringify(log));
  }
  await browser.close();
})();
