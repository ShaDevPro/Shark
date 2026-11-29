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

export function verifyMobileBuildToken(token, secret) {
  if (!secret || Buffer.byteLength(secret) < 32) return null;
  const [payload, suppliedSignature, extra] = String(token || '').split('.');
  if (!payload || !suppliedSignature || extra) return null;
  const expected = signature(payload, secret);
  const a = Buffer.from(suppliedSignature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!claims?.projectId || !claims?.userId || !claims?.jti || !claims?.digest || !['android', 'ios'].includes(claims?.platform)) return null;
    if (!Number.isInteger(claims.expiresAt) || claims.expiresAt <= Math.floor(Date.now() / 1000)) return null;
    return claims;
  } catch {
    return null;
  }
}
