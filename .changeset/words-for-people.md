---
"@shivaedev/form": minor
---

### Added

- A number check takes the unit of its field: `Schema.isBetween({ maximum: 10_000, minimum: 500 }, { unit: "mL" })` says `Enter 500 to 10,000 mL`.

### Changed

- A check without a message of its own speaks to the person and no longer in Effect's words. A number outside its range says `Enter 500 to 10,000` and not `Expected a value between 500 and 10000`. A number that is not whole, text that is too long and a space at the end have such words too. Everything else says `This does not look right`. A message in the schema still wins. A test that reads one of the old messages needs the new words.
