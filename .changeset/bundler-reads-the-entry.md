---
"@shivaedev/build": patch
"@shivaedev/react": patch
---

### Changed

- `@shivaedev/build`: The theme script and the prerendered pages are bundled from an entry that Vite reads itself, without a plugin of ours.
- `@shivaedev/react`: Whether a page still hydrates comes from the router's `useHydrated`.
