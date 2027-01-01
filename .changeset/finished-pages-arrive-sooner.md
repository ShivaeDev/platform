---
"@shivaedev/build": patch
"@shivaedev/server": patch
---

### Changed

- `@shivaedev/server`: Every page is compressed on its way to the browser. Until now only scripts and styles were, so a front page with drawings took 160 kB where 36 do.
- `@shivaedev/build`: A page with `prerendered: true` brings its styles with it and shows without a second request. With both, the front page of an app opens on a slow phone after 0.8 seconds instead of 1.6.
