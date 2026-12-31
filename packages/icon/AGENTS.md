# @shivaedev/icon

You are changing the package that turns Lucide's drawings into Effect UI elements. It should stay the smallest thing that does so: an app names an icon, gets an `<svg>` builder and ships nothing else.

`pnpm generate` writes `src/*Icon.ts` from the `lucide-react` in the catalog, and every install runs it, so the modules are not in git. An update of Lucide needs only a changeset. When it renames an icon, that entry is Breaking.

When goals conflict, they win in this order:

1. **An app ships what it draws.** One icon, one module, no list of them all anywhere.
2. **Only Effect.** Lucide is read while the package is built, and an app never installs it.
3. **An icon is a plain builder.** Size, color and name are chained by whoever draws it. An option for one of them would be a second way.
