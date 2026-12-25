---
"@shivaedev/contract": patch
---

### Fixed

- A page that opens asks once who is signed in. Browsers report every ordinary page load with the event that the client took for a return to the page, so most loads broke off the running session check and started it again.
