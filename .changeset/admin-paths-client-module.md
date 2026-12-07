---
"@shivaedev/quality": patch
---

### Fixed

- `imports/admin-paths` accepts a module's `module` file as composition beside `registration` and `modules`, so the client module in `client/module.tsx` that `files/named-after-export` asks for may list its admin pages from `#modules/<name>/admin/pages.ts` without a finding. Import the admin declarations through the package's `#` alias, which `imports/aliased` requires; `admin-paths` treats the alias and a relative path alike.
