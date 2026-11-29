import nodemailer from 'nodemailer';
import { config } from './config.js';
import { HttpError } from './errors.js';

let transporter;

export async function sendVerificationEmail({ email, name, token }) {
  if (!config.frontendUrl) throw new HttpError(503, "L'URL du frontend (FRONTEND_URL) n'est pas configurée.");
  const link = new URL('/', config.frontendUrl);
  link.searchParams.set('verify', token);
  const verificationUrl = link.toString();

  if (!config.smtpHost || !config.smtpFrom) {
    if (config.nodeEnv !== 'production' && config.devEmailLinks) return { sent: false, developmentUrl: verificationUrl };
    throw new HttpError(503, "L'envoi des e-mails n'est pas configuré (SMTP_HOST et SMTP_FROM).");
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.smtpSecure,
      auth: config.smtpUser ? { user: config.smtpUser, pass: config.smtpPassword } : undefined,
    });
  }
  const safeName = String(name || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  await transporter.sendMail({
    from: config.smtpFrom,
    to: email,
    subject: 'Confirmez votre adresse e-mail · Shark',
    text: `Bonjour ${name || ''},\n\nConfirmez votre adresse e-mail pour activer votre compte Shark :\n${verificationUrl}\n\nCe lien expire dans 24 heures. Si vous n'avez pas demandé de compte, ignorez ce message.`,
    html: `<div style="font-family:system-ui,sans-serif;max-width:520px;margin:32px auto;color:#18181b"><h1 style="font-size:22px">Bienvenue sur Shark</h1><p>Bonjour ${safeName || 'et bienvenue'},</p><p>Confirmez votre adresse e-mail pour activer votre compte.</p><p><a href="${verificationUrl}" style="display:inline-block;background:#18181b;color:#fff;text-decoration:none;padding:12px 18px;border-radius:8px">Confirmer mon adresse</a></p><p style="font-size:13px;color:#71717a">Ce lien expire dans 24 heures. Si vous n'avez pas demandé de compte, ignorez cet e-mail.</p></div>`,
  });
  return { sent: true, developmentUrl: null };
}
