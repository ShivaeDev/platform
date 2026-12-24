---
"@shivaedev/photos": minor
"@shivaedev/platform": minor
---

### Added

- `@shivaedev/photos`: People add photos to what they write, taken with the camera or chosen from the phone. `usePhotos`, `PhotoInput` and `Photo` are for the page, `photosMigration`, `photoRoutes` and `keepPhotos` for the server. A photo is made small, loses the place where it was taken, lives in PostgreSQL and is shown only to its owner and to those whom the app's rule allows. It is in the copy of somebody's data and goes with their account.
- `@shivaedev/platform`: Bring `@shivaedev/photos`, which keeps the photos of an app's people.
