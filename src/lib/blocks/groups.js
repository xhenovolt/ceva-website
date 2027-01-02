/** Groups of photos and videos. Staff type their names, so small differences in writing must not make two groups. */
export const readGroup = (name) => String(name ?? "").trim().replace(/\s+/g, " ");

/** Every group once, in the order in which it first appears. */
export function groupsOf(items) {
  const found = new Map();
  for (const { group } of items) {
    const name = readGroup(group);
    if (name && !found.has(name.toLowerCase())) found.set(name.toLowerCase(), name);
  }
  return [...found].map(([key, name]) => ({ key, name }));
}
