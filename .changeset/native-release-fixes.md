---
"@shivaedev/native": patch
---

### Fixed

- `release android --dry-run` works without `PLAY_SERVICE_ACCOUNT_FILE`, as an app's first upload by hand needs. It then asks Google Play nothing and says which checks it skipped. A release without `--dry-run` still needs the variable.
- The Android release compares the bundle's verified links and its `asset_statements` entry with the declaration's `association`, and does not upload a bundle that differs.
- A key file that the user may not read stops the release with the usual refusal, which begins with "Nothing was built or uploaded", instead of a bare file error.
- The README loads the settings file in the terminal instead of in a `package.json` script, so its path stays out of the repository. It says when to deploy the site for each system, how to try a signed bundle on a phone with `bundletool`, and every step and flag of a release built by hand.
