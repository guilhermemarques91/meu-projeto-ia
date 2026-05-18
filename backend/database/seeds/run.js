require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') });
const fs = require('fs');
const path = require('path');
const pool = require('../../config/database');

async function runSeeds() {
  const seedsDir = __dirname;
  const files = fs.readdirSync(seedsDir)
    .filter((f) => f.endsWith('.js') && f !== 'run.js')
    .sort();

  console.log(`Executando ${files.length} seed(s)...`);

  for (const file of files) {
    const seed = require(path.join(seedsDir, file));
    console.log(`  → ${file}`);
    await seed();
  }

  console.log('✓ Seeds concluídos.');
  await pool.end();
}

runSeeds().catch((err) => {
  console.error('Erro nos seeds:', err.message);
  process.exit(1);
});
