import { Router } from 'express';
import { projectIndex, readProject } from '../db.js';
import { bundleFiles } from '../engine/prompts.js';

const router = Router();

// Les apps générées sont servies dans un « bac à sable » (origine isolée) :
// elles ne peuvent ni lire les cookies de Shark ni appeler son API.
const SANDBOX_CSP = 'sandbox allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads';

// Lien de partage public : /share/:id
router.get('/share/:id', async (req, res, next) => {
  try {
    const meta = projectIndex.get(req.params.id);
    const isOwner = meta && req.user && meta.userId === req.user.id;
    if (!meta || (!meta.shared && !isOwner)) {
      return res.status(404).type('html').send(notFound());
    }
    const p = await readProject(req.params.id);
    if (!p?.html) return res.status(404).type('html').send(notFound());
    res.setHeader('Content-Security-Policy', SANDBOX_CSP);
    res.setHeader('Cache-Control', 'no-store');
    const html = p.target === 'web-vite'
      ? p.html
      : p.files && Object.keys(p.files).length ? bundleFiles(p.files) : p.html;
    res.type('html').send(html || p.html);
  } catch (e) { next(e); }
});

function notFound() {
  return `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Introuvable</title><body style="font-family:system-ui;display:grid;place-items:center;height:100vh;margin:0;color:#3f3f46">
<div style="text-align:center"><h1 style="font-size:20px;margin:0 0 8px">App introuvable</h1>
<p style="color:#a1a1aa;margin:0">Ce lien n'existe pas ou n'est plus partagé.</p></div></body></html>`;
}

export default router;
