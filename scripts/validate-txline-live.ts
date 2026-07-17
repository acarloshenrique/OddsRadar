import { loadEnvConfig } from "@next/env";

loadEnvConfig(process.cwd());

import {
  loadTxLineDiagnosticConfig,
  runTxLineLiveDiagnostic,
  safeDiagnosticError,
} from "../lib/txline-diagnostic";

async function main(): Promise<void> {
  try {
    const config = loadTxLineDiagnosticConfig();
    const report = await runTxLineLiveDiagnostic(config);
    process.stdout.write(JSON.stringify(report, null, 2) + "\n");
  } catch (error) {
    process.stderr.write(JSON.stringify(safeDiagnosticError(error), null, 2) + "\n");
    process.exitCode = 1;
  }
}

void main();
