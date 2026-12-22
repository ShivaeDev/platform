---
"@shivaedev/create-app": patch
"@shivaedev/test-kits": patch
---

### Changed

- `@shivaedev/test-kits`: `unreadableColors` checks what shadcn's components draw today: `destructive` text on its own tint, on every surface and on a hovered dark button, and a hovered primary button at 80%. White text on solid `destructive` and the tab label at 60% are no longer checked, so remove a filter for them. If a danger button is listed now, take the starter's `--destructive: light-dark(#991b1b, #fca5a5)`.

### Fixed

- `@shivaedev/create-app`: In a new app, the text of a red button, badge or notice is readable in the dark theme and under the pointer. Before, a red button on a dark card reached a contrast of 3.8:1 where 4.5:1 is the minimum. An existing app sets `--destructive: light-dark(#991b1b, #fca5a5)` in its `main.css`.
