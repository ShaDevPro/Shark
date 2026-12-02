import express, { Router } from 'express';
import { config } from '../config.js';
import { HttpError, rateLimiter, requireUser } from '../auth.js';

const router = Router();
router.use(requireUser);
const transcribeLimit = rateLimiter({ windowMs: 3600 * 1000, max: 12, key: (req) => `speech:${req.user.id}` });
const parseAudio = express.raw({ type: 'audio/*', limit: '12mb' });

router.post('/transcribe', transcribeLimit, parseAudio, async (req, res, next) => {
  try {
    if (!config.speechTranscriptionUrl || !config.speechTranscriptionApiKey) throw new HttpError(503, 'La dictée par serveur n’est pas configurée sur cette instance.');
    if (!Buffer.isBuffer(req.body) || req.body.length < 512) throw new HttpError(400, 'L’enregistrement audio est vide ou trop court.');
    const mime = String(req.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!['audio/webm', 'audio/ogg', 'audio/wav', 'audio/mp4', 'audio/mpeg', 'audio/aac', 'audio/flac'].includes(mime)) {
      throw new HttpError(415, 'Ce format audio n’est pas pris en charge.');
    }
    const language = ['fr', 'en', 'ar'].includes(String(req.query.language || '')) ? String(req.query.language) : 'fr';
    const extension = { 'audio/webm': 'webm', 'audio/ogg': 'ogg', 'audio/wav': 'wav', 'audio/mp4': 'mp4', 'audio/mpeg': 'mp3', 'audio/aac': 'aac', 'audio/flac': 'flac' }[mime];
    const form = new FormData();
    form.append('file', new Blob([req.body], { type: mime }), `recording.${extension}`);
    form.append('model', config.speechTranscriptionModel);
    form.append('language', language);
    let response;
    try {
      response = await fetch(config.speechTranscriptionUrl, {
        method: 'POST',
        headers: { Authorization: `Bearer ${config.speechTranscriptionApiKey}` },
        body: form,
        signal: AbortSignal.timeout(90000),
      });
    } catch { throw new HttpError(502, 'Le service de dictée n’a pas répondu. Vous pouvez réessayer ou saisir le texte.'); }
    let result = null;
    try { result = await response.json(); } catch { /* réponse invalide */ }
    if (!response.ok) throw new HttpError(502, `La transcription a échoué (${response.status}). Réessayez ou saisissez le texte.`);
    const text = String(result?.text || '').trim().slice(0, 10000);
    if (!text) throw new HttpError(422, 'Aucune parole claire n’a été détectée. Réessayez ou saisissez le texte.');
    res.setHeader('Cache-Control', 'no-store');
    res.json({ text });
  } catch (error) { next(error); }
});

export default router;
