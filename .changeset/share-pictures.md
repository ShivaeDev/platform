---
"@shivaedev/build": minor
"@shivaedev/react": minor
"@shivaedev/server": minor
---

### Added

- `@shivaedev/build`: Draw a picture for every prerendered page, from its title and description with the app's name, icon, colors and font, and write the canonical address and the preview tags that go with it.
- `@shivaedev/build`: Write `sitemap.xml` and `robots.txt` from the prerendered pages.
- `@shivaedev/react`: Mark a route `staticData: { invitation: true }`, and its links show the fixed title, description and picture of its `head` in a chat.
- `@shivaedev/react`: Pass `picture` to `prerenderPages` to draw the pictures with a component of your own.
- `@shivaedev/server`: Serve the pictures, the previews of invitations, `/sitemap.xml` and `/robots.txt`, all with the app's address from `PUBLIC_URL`, which a build no longer needs.

### Breaking

- `@shivaedev/react`: Remove `image` from `prerenderPages`. Delete it, and each page gets a picture of its own; for a picture you already have, give the route an `og:image` with its whole address.
- `@shivaedev/build`: Need the `@shivaedev/server` of the same release, which completes the addresses in the pages. An app that wrote its own `robots.txt` or `sitemap.xml` into `public/` deletes it.
