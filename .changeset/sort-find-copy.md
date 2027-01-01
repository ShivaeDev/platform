---
"@shivaedev/kit": minor
"@shivaedev/form": patch
"@shivaedev/test-kits": minor
"@shivaedev/mcp": patch
"@shivaedev/chat": patch
---

### Added

- `@shivaedev/kit`: `SortableList` lets somebody put rows in order with a finger, a mouse or the keyboard, and saves the new order.
- `@shivaedev/kit`: `Combobox` finds one or several of very many by typing.
- `@shivaedev/kit`: `CopyButton` copies a text and, where the browser refuses, shows it to copy by hand.
- `@shivaedev/kit`: `Details` is a row that opens on the spot.
- `@shivaedev/test-kits`: `fakeClipboard` shows a story what was copied.

### Fixed

- `@shivaedev/kit`: Two controls of different kinds with the same words side by side, such as a button and its help, no longer leave the page empty.
- `@shivaedev/form`: A refused save opens the closed section in which the wrong field stands.
- `@shivaedev/mcp`: Where the browser refuses to copy a token, it stands there selected.
- `@shivaedev/chat`: Where the browser refuses to copy what a tool got or gave, it stands there selected.
