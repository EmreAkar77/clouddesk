export function formatJson(input: string, compact = false): string {
  return JSON.stringify(JSON.parse(input) as unknown, null, compact ? 0 : 2);
}
