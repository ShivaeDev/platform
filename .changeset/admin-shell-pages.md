---
"@shivaedev/react": minor
---

### Breaking

- `SessionRouting`'s `adminShell` now receives `AdminShellProps` from `@shivaedev/react/client/adminLayoutRoute.ts`: `children` and `pages`, the modules' admin pages the viewer may open, checked against the same permissions the admin guards apply. A shell that read `adminPages` from the root route context and filtered it with `useCan` takes `pages` from its props instead and drops both: `function AdminShell({ children, pages }: AdminShellProps)`.
