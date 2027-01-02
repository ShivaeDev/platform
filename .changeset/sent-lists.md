---
"@shivaedev/contract": patch
"@shivaedev/errors": patch
"@shivaedev/form": patch
"@shivaedev/identity": patch
"@shivaedev/server": patch
---

### Changed

- `@shivaedev/identity`: The log of a call that failed tells a list that was sent by its length, such as `<87 items>`. Until now it held up to 50 of its entries, which can be 50 people with their addresses.
