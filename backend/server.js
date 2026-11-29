// Lancement local : `npm run dev` (lit le fichier .env s'il existe).
try { process.loadEnvFile?.('.env'); } catch { /* pas de .env */ }

const { default: app } = await import('./src/app.js');
const port = Number(process.env.PORT || 3001);

app.listen(port, () => {
  console.log(`\n  API Shark : http://localhost:${port}`);
  if (!process.env.OPENROUTER_API_KEY) console.warn('  ⚠  OPENROUTER_API_KEY manquante : la génération est désactivée.');
  if (!process.env.DATABASE_URL && !process.env.POSTGRES_URL) console.warn('  ⚠  DATABASE_URL manquante : la base de données est indisponible.');
});
