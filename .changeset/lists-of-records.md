---
"@shivaedev/form": minor
"@shivaedev/kit": patch
---

### Added

- `@shivaedev/form`: A list of structs asks for its rows one by one: `recipe.ingredients("Ingredients", "Ingredient", (each) => [each.foodId("Food", foods), each.grams("Amount")])`. A person adds, moves and removes rows and puts a removed one back, what is wrong is said in its row, and drafts, newer records and refusals of the server follow each row. Rows may be one of several cases and hold lists of their own. `value` reads the rows while somebody writes them, and `add` puts rows below them.
- `@shivaedev/form`: A group that may be missing, `Schema.NullOr(Schema.Struct(…))`, is a box to tick with its fields below it: `order.gift("This is a gift", (gift) => [gift.from("From")])`. Until now it needed `.draw`.
- `@shivaedev/form`: A struct drawn with a label is a group with a heading, `customer.address("Address", address)`, and the same `viewOf` fits a group, a group that may be missing and a row. `casesOf` from `@shivaedev/form/ui/casesOf.ts` shares the cases of a union.
- `@shivaedev/form`: Pairs for a choice are searched by typing above fifteen. A third text in a pair is found as well, and tells two of the same name apart. A pair with `undefined` in it is not offered.

### Breaking

- `@shivaedev/form`: A view made with `viewOf` has no third argument. Make it a function that takes what it needs from the page and returns the view: `const lineOf = (products) => viewOf(Line, (line) => […])`. Its `ui` has `h`, `row` and `set`, and no `save`.
- `@shivaedev/form`: A case that asks for nothing is its word alone: write `rest: "Rest"` in place of `rest: ["Rest", () => null]`.
- `@shivaedev/form`: Pairs for a field that may be `null` need one that says what nothing is called, `[[null, "None"], ...pairs]`, and a yes or no that may be `null` needs its three words, `{ false: "No", null: "Not asked", true: "Yes" }`. Before, nobody could take such a choice back, and "not asked" looked like a no.

### Fixed

- `@shivaedev/form`: A saved choice that the page no longer offers because of what somebody changed in the form is told as "Pick again", where it was sent all the same.
- `@shivaedev/kit`: Once one of two choices of the same name is picked in a `Combobox`, the field shows the text that tells them apart.
