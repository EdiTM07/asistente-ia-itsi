import { loadEnv } from '../config/env.js';
import { createContainer } from '../container.js';

/**
 * CLI script to load sample documents and sample key facts (requires AI embedding key).
 */
async function main() {
  const env = loadEnv(process.env);
  const container = createContainer({ env });
  try {
    const result = await container.modules.system.service.loadSampleData(null);
    process.stdout.write(`${JSON.stringify(result)}\n`);
  } finally {
    await container.close();
  }
}

main().catch((err) => {
  process.stderr.write(`seed-sample failed: ${err.message}\n`);
  process.exit(1);
});
