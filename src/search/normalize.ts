const ABBREVIATIONS: Record<string, string> = {
  ltd: 'limited',
  pvt: 'private',
};

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter((word) => word !== '')
    .map((word) => ABBREVIATIONS[word] ?? word)
    .join(' ');
}
