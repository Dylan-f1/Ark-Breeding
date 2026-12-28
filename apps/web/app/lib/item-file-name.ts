// Which item a picture file stands for, when it was saved from a browser on the ARK wiki. No import:
// scripts/build-item-icons.mjs loads this file directly with Node.

const stripParenthesis = (name: string) => name.replace(/\s*\([^()]*\)$/, "");

/**
 * The known item named by a file (without its extension), or null. A thumbnail prefix ("300px-"),
 * underscores, letter case and a final parenthesis are ignored, unless that leaves two items: then
 * the exact name wins, else the name without a parenthesis.
 */
export function itemNameFromFile(fileName: string, known: Iterable<string>): string | null {
  const names = [...known];
  if (names.includes(fileName)) return fileName;
  const wanted = fileName.replace(/^\d+px-/i, "").replaceAll("_", " ").trim().toLowerCase();
  const exact = names.find((name) => name.toLowerCase() === wanted);
  if (exact) return exact;
  const bare = stripParenthesis(wanted);
  const close = names.filter((name) => stripParenthesis(name.toLowerCase()) === bare);
  if (close.length === 1) return close[0]!;
  return close.find((name) => stripParenthesis(name) === name) ?? null;
}
