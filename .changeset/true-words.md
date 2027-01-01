---
"@shivaedev/email": patch
"@shivaedev/form": patch
"@shivaedev/mcp": patch
"@shivaedev/rate-limit": patch
---

### Changed

- `@shivaedev/form`: A screen reader hears words that are true for every form: "One moment…" and "Done" instead of "Saving…" and "Saved", and a refused form names what to fix without "Not saved." before it. Until now signing in and deleting an account said that something was saved. A test that reads these words needs the new ones.
- `@shivaedev/rate-limit`: Whoever has to wait for more than a minute reads for how long, such as "Too many attempts. Try again in 12 minutes."

### Fixed

- `@shivaedev/email`: A long link or address no longer makes a mail wider than the phone in Gmail, and the button keeps its padding in Outlook for Windows.
- `@shivaedev/mcp`: The panel of personal tokens says that a new password ends them too.
