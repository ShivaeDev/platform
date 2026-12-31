---
"@shivaedev/errors": patch
---

### Fixed

- Logs and error reports now hide the secret in texts such as `Invalid bearer token: abc` and `Basic password=abc`, where the word after the scheme names it. The word was hidden in its place.
- A page's error report hides a named secret also when an odd quote stands before it.
