---
"@shivaedev/admin": minor
"@shivaedev/build": minor
---

### Added

- `@shivaedev/admin`: `tailwind.css` holds the `--color-*` names of the ready admin pages and of stock shadcn components, the variants `dark`, `data-open`, `data-closed`, `data-active`, `data-horizontal` and `data-vertical`, and the `@source` of the ready pages.
- `@shivaedev/build`: `appViteConfig` adds that file behind the `@import "tailwindcss"` of an application's stylesheet. Delete these lines from your stylesheet and keep the values in `:root`. A line that you keep wins over the added one.
- `@shivaedev/build`: `vite build` fails when a page uses one of these colors and the stylesheet gives it no value, and names the color.

### Breaking

- `@shivaedev/build`: `dark:` classes follow the class `dark` of the page in every application that uses `appViteConfig`. An application whose `dark:` classes followed the system's color scheme, because its stylesheet had no `dark` variant, puts `data-theme="system"` on the `<html>` of its `index.html`, and the build keeps the class current.
