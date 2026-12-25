---
"@shivaedev/build": patch
"@shivaedev/server": patch
---

### Changed

- `@shivaedev/build`: `vite build` puts a brotli copy, `.br`, beside each script and style. An installed app gets none.
- `@shivaedev/server`: The host sends that copy to every browser that reads brotli. A first opening of the starter loads 45 KB less than with gzip and is about 40 ms faster on 4G. There is nothing to set.
