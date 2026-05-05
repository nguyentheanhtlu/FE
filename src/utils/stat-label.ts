/** Turn camelCase or snake_case API keys into short labels for cards. */
export function formatStatLabel(key: string): string {
  const spaced = key
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ");
  const trimmed = spaced.trim();
  return trimmed.length ? trimmed.charAt(0).toUpperCase() + trimmed.slice(1) : key;
}
