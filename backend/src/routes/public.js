import { Router } from 'express';
import { q } from '../db.js';
import { bundleFiles } from '../engine/prompts.js';

const router = Router();

// Les apps partagées sont servies dans un « bac à sable » (origine opaque) :
// elles ne peuvent ni lire les données du domaine ni appeler l'API en tant qu'utilisateur.
const SANDBOX_CSP = 'sandbox allow-scripts allow-forms allow-modals allow-popups allow-popups-to-escape-sandbox allow-downloads';

// Lien de partage public : /share/:id
router.get('/share/:id', async (req, res, next) => {
  try {
    const { rows } = await q('SELECT html, files, shared FROM projects WHERE id = $1', [String(req.params.id).slice(0, 64)]);
    const p = rows[0];
    if (!p || !p.shared || !p.html) return res.status(404).type('html').send(notFound());
    res.setHeader('Content-Security-Policy', SANDBOX_CSP);
    res.setHeader('Cache-Control', 'public, max-age=30');
    const html = p.files && Object.keys(p.files).length ? bundleFiles(p.files) : p.html;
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
