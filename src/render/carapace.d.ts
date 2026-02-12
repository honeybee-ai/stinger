declare module '@honeybee-ai/carapace' {
  export function scan(text: string): { action: string; score: number; findings: unknown[] };
  export function isSafe(text: string): boolean;
}
