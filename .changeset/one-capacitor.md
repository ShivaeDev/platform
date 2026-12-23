---
"@shivaedev/native": patch
---

### Fixed

- `@shivaedev/native`: The notes for Capacitor 9 named two of the four `overrides` that an app needs, so `pnpm peers check` still failed. Add `"@aparajita/capacitor-secure-storage>@capacitor/android"` and `"@aparajita/capacitor-secure-storage>@capacitor/ios"` with 9.2.0 beside the lines for `@capacitor/app` and `@capacitor/core`. The README shows all four.
