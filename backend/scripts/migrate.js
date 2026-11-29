// Crée les tables manuellement (facultatif : l'API le fait aussi au premier appel).
// Usage : DATABASE_URL=postgres://... npm run migrate
try { process.loadEnvFile?.('.env'); } catch { /* pas de .env */ }
const { q, SCHEMA } = await import('../src/db.js');
await q(SCHEMA);
console.log('Base de données prête.');
process.exit(0);
