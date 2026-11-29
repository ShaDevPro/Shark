// ─────────────────────────────────────────────────────────────
//  Utilise le backend local pendant le développement. En production, laissez
//  cette valeur vide pour saisir l'adresse du backend dans l'interface.
// ─────────────────────────────────────────────────────────────
const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
window.SHARK_API_URL = isLocal ? 'http://localhost:3001' : '';
window.ATELIER_API_URL = window.SHARK_API_URL; // compatibilité avec les anciennes configurations
