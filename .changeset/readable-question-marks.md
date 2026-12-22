---
"@shivaedev/errors": patch
---

### Fixed

- A message with a `?` or a `#`, such as "Order #42 is already paid.", reaches the browser, the log and the error report whole. Masking took each of them for the start of a web address and hid the text after it. It now masks the query, the fragment and the sign-in part of an address only, up to the next space or double quote, so a value in an address with a bare space in it is masked up to that space.
