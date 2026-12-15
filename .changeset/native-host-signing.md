---
"@shivaedev/native": patch
---

### Changed

- `@shivaedev/native`: The README sets up page updates by signing them in the host's own build: `NATIVE_UPDATE_KEY` is a secret variable of the host, and its build command runs `pnpm build && pnpm exec shivaedev-native updates build`, so `dist-updates/` ships with the deployed site beside `dist/`. A separate build that alone holds the key stays an option. `updates keys` and the refusal of `release` for a host without an update name the build for production instead of a separate build.
