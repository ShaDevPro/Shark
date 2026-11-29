import crypto from 'node:crypto';

function sourceFiles(project = {}) {
  if (project.files && Object.keys(project.files).length) return project.files;
  return project.html ? { 'index.html': project.html } : {};
}

export function mobileProjectDigest(project = {}) {
  const files = sourceFiles(project);
  const orderedFiles = Object.keys(files).sort().map((name) => [name, String(files[name])]);
  const data = JSON.stringify({ id: String(project.id || ''), name: String(project.name || ''), files: orderedFiles });
  return crypto.createHash('sha256').update(data).digest('base64url');
}

function signature(encodedPayload, secret) {
  return crypto.createHmac('sha256', secret).update(encodedPayload).digest('base64url');
}

export function createMobileBuildToken(claims, secret) {
  if (!secret || Buffer.byteLength(secret) < 32) throw new Error('MOBILE_BUILD_TOKEN_SECRET doit contenir au moins 32 octets.');
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  return `${payload}.${signature(payload, secret)}`;
}
