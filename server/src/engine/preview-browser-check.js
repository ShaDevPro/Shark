import { createServer } from 'node:http';
import { chromium } from 'playwright-core';

const browserChannels = ['msedge', 'chrome'];
const navigationTimeoutMs = 15_000;
const settleTimeMs = 1_500;
const maxCapturedErrors = 12;

function isPrivateHost(hostname) {
  const host = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  return host === 'localhost' || host === '::1' || host === '0.0.0.0'
    || /^127\./.test(host) || /^10\./.test(host) || /^192\.168\./.test(host)
    || /^172\.(?:1[6-9]|2\d|3[01])\./.test(host) || /^169\.254\./.test(host);
}

async function launchInstalledBrowser() {
  const failures = [];
  for (const channel of browserChannels) {
    try {
      return { browser: await chromium.launch({ channel, headless: true, timeout: 10_000 }), channel };
    } catch (error) {
      failures.push(`${channel}: ${String(error?.message || error).split('\n')[0].slice(0, 220)}`);
    }
  }
  return { browser: null, failures };
}

export async function checkPreviewInBrowser(html, { signal } = {}) {
  const startedAt = Date.now();
  if (typeof html !== 'string' || !html.trim()) {
    return { available: true, rendered: false, durationMs: 0, issue: 'Le build Web ne contient pas de page HTML à ouvrir.' };
  }
  if (signal?.aborted) throw signal.reason || new Error('Vérification de l’aperçu annulée.');

  const server = createServer((request, response) => {
    if (!['GET', 'HEAD'].includes(request.method || '')) {
      response.writeHead(405, { Allow: 'GET, HEAD' }).end();
      return;
    }
    response.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'self' data: blob: https:; script-src 'self' 'unsafe-inline' 'unsafe-eval' https: data: blob:; style-src 'self' 'unsafe-inline' https: data:; img-src 'self' data: blob: https:; font-src 'self' data: https:; connect-src 'self' https: wss:; frame-src 'self' https: data: blob:",
      'X-Content-Type-Options': 'nosniff',
    });
    if (request.method === 'HEAD') response.end();
    else response.end(html);
  });

  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });

  let browser;
  let abortHandler;
  try {
    const launched = await launchInstalledBrowser();
    browser = launched.browser;
    if (!browser) {
      return {
        available: false,
        rendered: false,
        durationMs: Date.now() - startedAt,
        issue: `Infrastructure navigateur : aucun navigateur Chromium installé n’a pu être lancé. ${launched.failures.join(' | ')}`,
      };
    }

    abortHandler = () => {
      server.closeAllConnections?.();
      browser?.close().catch(() => {});
    };
    signal?.addEventListener('abort', abortHandler, { once: true });

    const context = await browser.newContext({
      viewport: { width: 1365, height: 900 },
      deviceScaleFactor: 1,
      serviceWorkers: 'block',
      acceptDownloads: false,
      javaScriptEnabled: true,
    });
    const page = await context.newPage();
    page.setDefaultTimeout(navigationTimeoutMs);
    const pageErrors = [];
    const consoleErrors = [];
    const failedRequests = [];
    const origin = `http://127.0.0.1:${server.address().port}`;

    await context.route('**/*', async (route) => {
      let url;
      try { url = new URL(route.request().url()); }
      catch { await route.abort(); return; }
      const isOwnPreview = url.origin === origin;
      if (!isOwnPreview && isPrivateHost(url.hostname)) {
        await route.abort('blockedbyclient');
        return;
      }
      await route.continue();
    });
    page.on('pageerror', (error) => {
      if (pageErrors.length < maxCapturedErrors) pageErrors.push(String(error?.stack || error?.message || error).slice(0, 900));
    });
    page.on('console', (message) => {
      if (message.type() === 'error' && consoleErrors.length < maxCapturedErrors) {
        consoleErrors.push(message.text().slice(0, 500));
      }
    });
    page.on('requestfailed', (request) => {
      if (request.url().startsWith(origin) && failedRequests.length < maxCapturedErrors) {
        failedRequests.push({ url: request.url().slice(0, 350), error: String(request.failure()?.errorText || 'Échec réseau').slice(0, 240) });
      }
    });

    try {
      await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded', timeout: navigationTimeoutMs });
      await page.waitForLoadState('load', { timeout: navigationTimeoutMs }).catch(() => {});
      await page.waitForTimeout(settleTimeMs);
    } catch (error) {
      pageErrors.push(`Navigation : ${String(error?.message || error).slice(0, 900)}`);
    }
    if (signal?.aborted) throw signal.reason || new Error('Vérification de l’aperçu annulée.');

    const pageState = await page.evaluate(() => {
      const body = document.body;
      const text = String(body?.innerText || '').replace(/\s+/g, ' ').trim();
      const visible = (element) => {
        if (!element?.getClientRects().length) return false;
        const style = getComputedStyle(element);
        return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity || 1) > 0.02;
      };
      const candidates = Array.from(body?.querySelectorAll('h1,h2,h3,p,a,button,[role="button"],[role="main"],main,article,canvas,img,video,input,select,textarea') || []);
      const visibleElements = candidates.filter(visible);
      const visibleTextElements = visibleElements.filter((element) => String(element.innerText || element.getAttribute('aria-label') || '').trim());
      const visualElements = visibleElements.filter((element) => /^(CANVAS|IMG|VIDEO|INPUT|SELECT|TEXTAREA)$/.test(element.tagName));
      const loadingOnly = /^(?:loading|chargement|please wait|patientez|\.{1,3})[.!…\s]*$/i.test(text);
      return {
        title: String(document.title || '').slice(0, 160),
        bodyText: text.slice(0, 700),
        bodyTextLength: text.length,
        visibleTextCount: visibleTextElements.length,
        visibleVisualCount: visualElements.length,
        rootStates: Array.from(document.querySelectorAll('#root,#app,[data-reactroot]')).slice(0, 8).map((element) => ({
          id: element.id,
          childCount: element.childElementCount,
          text: String(element.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 160),
        })),
        loadingOnly,
      };
    }).catch((error) => ({ title: '', bodyText: '', bodyTextLength: 0, visibleTextCount: 0, visibleVisualCount: 0, rootStates: [], loadingOnly: false, evaluateError: String(error?.message || error).slice(0, 400) }));
    const rendered = !pageErrors.length && !pageState.loadingOnly
      && (pageState.visibleTextCount > 0 || pageState.visibleVisualCount > 0);
    const issue = rendered ? '' : pageErrors.length
      ? `Erreur JavaScript dans l’aperçu : ${pageErrors[0]}`
      : `L’interface reste vide ou bloquée dans le navigateur après le chargement. Diagnostic : ${JSON.stringify(pageState)}`;

    await context.close().catch(() => {});
    return {
      available: true,
      rendered,
      browser: launched.channel,
      durationMs: Date.now() - startedAt,
      issue,
      pageErrors,
      consoleErrors,
      failedRequests,
      pageState,
    };
  } finally {
    signal?.removeEventListener('abort', abortHandler);
    await browser?.close().catch(() => {});
    server.closeAllConnections?.();
    await new Promise((resolve) => server.close(() => resolve())).catch(() => {});
  }
}
