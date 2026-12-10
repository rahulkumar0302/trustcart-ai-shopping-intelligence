import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { upgradeCatalogToInr500 } from '../services/catalogUpgradeService.js';

async function main() {
  const rate = env.usdToInrRate || 84.5;
  await connectDB();
  try {
    const result = await upgradeCatalogToInr500({ rate });
    console.log('[CATALOG_UPGRADE_500]', JSON.stringify(result));
  } finally {
    await disconnectDB();
  }
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[CATALOG_UPGRADE_ERROR]', err?.message || err);
    process.exit(1);
  });
