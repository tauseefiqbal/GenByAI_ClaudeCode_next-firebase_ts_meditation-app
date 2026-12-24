export const MAX_TOKENS = 300;

/** Lowercase whole words from an entry, stored alongside it so Firestore can search private entries. */
export function searchTokens(...texts: string[]): string[] {
  const words =
    texts
      .join(" ")
      .normalize("NFKC")
      .toLowerCase()
      .match(/[\p{L}\p{N}]+/gu) ?? [];
  return [...new Set(words.filter((w) => w.length > 1 && w.length <= 40))].slice(0, MAX_TOKENS);
}

export function parseTags(value: string): string[] {
  return [
    ...new Set(
      value
        .split(",")
        .map((t) => t.trim().replace(/^#/, "").toLowerCase())
        .filter(Boolean),
    ),
  ];
}
