import type { ScanFn } from './engine.js';

/**
 * Create a Carapace scan function for the render guard gate.
 * Dynamically imports @honeybee-ai/carapace to keep it optional.
 * If carapace is not installed, returns a no-op scan that passes everything.
 */
const SCANNER_MODULE: string = '@honeybee-ai/carapace';

export async function createGuard(): Promise<ScanFn> {
  try {
    const carapace = await import(/* @vite-ignore */ SCANNER_MODULE);
    const scanImpl = carapace.scan || carapace.default?.scan;
    if (typeof scanImpl !== 'function') {
      return noopScan;
    }
    return (text: string) => {
      const result = scanImpl(text);
      return {
        action: result.action || 'PASS',
        score: result.score || 0,
        findings: result.findings || [],
      };
    };
  } catch {
    // Carapace not installed — pass everything
    return noopScan;
  }
}

function noopScan(_text: string): { action: string; score: number; findings: unknown[] } {
  return { action: 'PASS', score: 0, findings: [] };
}

/**
 * Synchronous guard wrapper for environments where carapace is already loaded.
 */
export function createGuardSync(scanFn: (text: string) => { action: string; score: number; findings: unknown[] }): ScanFn {
  return (text: string) => ({
    action: scanFn(text).action || 'PASS',
    score: scanFn(text).score || 0,
    findings: scanFn(text).findings || [],
  });
}
