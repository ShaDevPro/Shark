export class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.expose = true;
    this.code = code;
  }
}

// Enveloppe un handler async pour transmettre les erreurs à Express
export const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
