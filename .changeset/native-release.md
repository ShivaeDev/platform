---
"@shivaedev/native": minor
---

### Added

- `shivaedev-native release android|ios --build 8 --version 1.2.0` builds the app from a clean checkout, signs it with your keys, compares the signed file with the declaration and uploads it to the testers of Google Play's internal testing or of TestFlight. It lists everything that is missing before it builds, asks the store for the highest build number, and says after a failure whether the store may have the build. It names no other track. `--dry-run` stops before the upload and leaves the signed file. The README leads from no store account to the first build on each store.
