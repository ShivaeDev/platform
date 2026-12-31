---
"@shivaedev/quality": minor
---

### Breaking

- Node now loads `*.spec.ts` and `*.heavy.spec.ts` files by itself, without Vite, so they start faster and find modules as the app does. `.dom`, `.unit` and `.slow` files still go through Vite. A test that fails with `Unknown file extension ".tsx"` imports a component: put `.dom` in its name, or load the component with `await import(...)` in the part of the story kit that opens a page.
