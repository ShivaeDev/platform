---
"@shivaedev/create-app": minor
---

### Breaking

- A generated app has one gate script, `ready`, which runs `quality ci`; the `ci` script is removed, and the generated GitHub Actions workflow runs `pnpm ready --coverage`. To migrate an app, set `"ready": "quality ci"` in `package.json`, delete the `ci` script, and change `pnpm run ci` to `pnpm ready` in `.github/workflows/ci.yml` and any other script or doc that calls it.
