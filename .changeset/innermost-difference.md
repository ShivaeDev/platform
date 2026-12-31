---
"@shivaedev/test-story": patch
---

### Changed

- A wrong row of `outcomes` names the innermost field that differs, such as `alice's message, at headers.apns-priority: expected "10", but got "5"`. The diff appears only when a value is too long to print or more than three fields differ.

### Fixed

- A matcher inside an expected list or object prints as `StringContaining "B"` instead of its internals.
- A failed readout shows at most 200 characters of each field of its error, so a parse error no longer prints the whole file.
