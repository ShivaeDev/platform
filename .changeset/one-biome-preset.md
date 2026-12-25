---
"@shivaedev/quality": minor
---

### Breaking

- Every `biome.json` extends `@shivaedev/quality/biome/preset.json` and nothing else; a nested one may say `"extends": "//"` instead. Quality no longer reads other presets, so `suppressions/biome-overrides` reports them. Move what a second preset set into `biome.json` itself. The finding `biome/preset` is now part of this rule.

### Fixed

- `suppressions/biome-overrides` reports a nested `biome.json` without `extends`. Biome dropped every shared check for the files under it, and nothing said so.
