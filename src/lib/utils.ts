/** Joins class names, skipping empty ones. A dependency-free stand-in for
    shadcn's `cn` — this project has no Tailwind, so no class merging needed. */
export function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}
