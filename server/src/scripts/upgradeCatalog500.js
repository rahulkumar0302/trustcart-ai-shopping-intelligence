import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import {
  EXPECTED_PRODUCTION_DB_NAME,
  upgradeCatalogToInr500,
} from '../services/catalogUpgradeService.js';

export function parseUpgradeCliArgs(argv = []) {
  let dryRun = false;
  let confirmDb = '';
  let rate = env.usdToInrRate || 84.5;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--confirm-db' && argv[i + 1]) {
      confirmDb = String(argv[i + 1]).trim();
      i += 1;
    } else if (arg.startsWith('--confirm-db=')) {
      confirmDb = arg.slice('--confirm-db='.length).trim();
    } else if (arg === '--rate' && argv[i + 1]) {
      rate = Number(argv[i + 1]);
      i += 1;
    } else if (arg.startsWith('--rate=')) {
      rate = Number(arg.slice('--rate='.length));
    } else if (arg.startsWith('-')) {
      throw new Error(`Unknown CLI flag: ${arg}`);
    }
  }

  if (!Number.isFinite(rate) || rate <= 0) {
    throw new Error('Exchange rate must be a positive number');
  }

  return { dryRun, confirmDb, rate };
}

export async function runUpgradeCatalogCli({
  argv = process.argv.slice(2),
  manageConnection = true,
  mongoUri = undefined,
} = {}) {
  const { dryRun, confirmDb, rate } = parseUpgradeCliArgs(argv);

  if (!dryRun) {
    if (!confirmDb) {
      throw new Error(
        `Refusing write migration without explicit database confirmation. Re-run with --confirm-db=${EXPECTED_PRODUCTION_DB_NAME} (or use --dry-run first).`
      );
    }
    if (confirmDb !== EXPECTED_PRODUCTION_DB_NAME) {
      throw new Error(
        `Refusing write migration: --confirm-db must be exactly "${EXPECTED_PRODUCTION_DB_NAME}" (got "${confirmDb}").`
      );
    }
  } else if (confirmDb && confirmDb !== EXPECTED_PRODUCTION_DB_NAME) {
    throw new Error(
      `Invalid --confirm-db="${confirmDb}": expected "${EXPECTED_PRODUCTION_DB_NAME}".`
    );
  }

  if (manageConnection) {
    await connectDB(mongoUri);
  }

  try {
    return await upgradeCatalogToInr500({
      rate,
      dryRun,
      expectedDbName: dryRun ? confirmDb || '' : EXPECTED_PRODUCTION_DB_NAME,
    });
  } finally {
    if (manageConnection) {
      await disconnectDB();
    }
  }
}

const isDirectRun =
  Boolean(process.argv[1]) &&
  process.argv[1].replace(/\\/g, '/').endsWith('scripts/upgradeCatalog500.js');

if (isDirectRun) {
  runUpgradeCatalogCli({ manageConnection: true })
    .then((result) => {
      console.log('[CATALOG_UPGRADE_500]', JSON.stringify(result));
      process.exit(0);
    })
    .catch((err) => {
      console.error('[CATALOG_UPGRADE_ERROR]', err?.message || 'Migration failed');
      process.exit(1);
    });
}
