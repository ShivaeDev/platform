---
"@shivaedev/build": minor
---

### Breaking

- `@shivaedev/build`: `appViteConfig` and `buildPlugin` no longer take `bundleCheck`; the bundle check always runs. An application with old-form contracts or operation files in its browser bundle lists their folders in `oldFormFolders` instead of passing `bundleCheck: false`.
- `@shivaedev/build`: the dev server no longer reads `VITE_PORT`. It listens on 5173 unless the fourth argument of `appViteConfig` sets `webPort`; pass `{ webPort: Number(process.env.VITE_PORT) }` there if the app chooses its port from the environment.
