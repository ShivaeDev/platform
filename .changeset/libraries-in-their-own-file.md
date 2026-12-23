---
"@shivaedev/build": patch
---

### Changed

- `@shivaedev/build`: The first visit after you deploy a change to your app is faster. The build now keeps the libraries in a file of their own, so a returning browser fetches only your code again: about 0.5 seconds less on good 4G and 1.5 seconds less on a weak connection, measured with a new app. You change nothing. A deployment that also updates a library sends the libraries once more.
