# Changelog

## 0.1.1 - 2026-12-24

### Fixed

- Guests can no longer add photos. Anybody can become a guest again and again, so the limit of 100 photos an hour did not hold them. The server answers `Forbidden`.
- A photo that several places show at the same time is loaded once, and it no longer turns grey for a moment when it moves from one place on the page to another. It is still forgotten when no place shows it.
- One internet address can add at most 300 photos a day, beside the 100 an hour for each person. A stranger could make one account after another and fill the disk of the database. Whoever meets a limit now reads "You added a lot of photos. Try again later."

## 0.1.0 - 2026-12-24

### Added

- People add photos to what they write, taken with the camera or chosen from the phone. `usePhotos`, `PhotoInput` and `Photo` are for the page, `photosMigration`, `photoRoutes` and `keepPhotos` for the server. A photo is made small, loses the place where it was taken, lives in PostgreSQL and is shown only to its owner and to those whom the app's rule allows. It is in the copy of somebody's data and goes with their account.
