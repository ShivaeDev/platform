---
"@shivaedev/create-app": patch
---

### Changed

- `@shivaedev/create-app`: the `AGENTS.md` of a new app is a third shorter: it leaves out what `pnpm lint` reports anyway and what the README says. It shows `useClient` and `useAuth`, with which a component gets its client and the sign-in actions. It now says that a command needs `invalidates` only for a write that no repository sees.
- `@shivaedev/create-app`: `create-app update` gives an existing app the shorter `AGENTS.md`. Sections and sentences of your own stay. If you changed a paragraph that is now shorter or gone, Git shows a conflict in this one file, and you choose.
