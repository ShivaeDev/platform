---
"@shivaedev/kit": patch
"@shivaedev/table": patch
---

### Fixed

- `@shivaedev/kit`: In Safari, a dialog that closes gives the focus back to the button that opened it, also from inside another dialog or a popover.
- `@shivaedev/kit`: On an iPhone, a date and a time beside each other fit their row and are as high as the other fields. In Safari on a Mac, an empty one is grey and no longer looks filled in with today.
- `@shivaedev/kit`: On an iPhone, a form with `Choices` no longer jumps at the first tap, which then hit the button below the one that was meant.
- `@shivaedev/kit`: In Safari, `Choices` in a `List` stands in its row like the others, without a grey strip above it.
- `@shivaedev/table`: In Safari, the headings of a table show again, and the line between two rows reaches below the first column.
