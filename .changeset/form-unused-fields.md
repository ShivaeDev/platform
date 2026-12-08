---
"@shivaedev/form": minor
---

### Breaking

- Remove `number` from `@shivaedev/form/field.ts`. Declare a required numeric input field as `Schema.Trim.pipe(Schema.decodeTo(Schema.NonEmptyString.pipe(Schema.decodeTo(Schema.FiniteFromString))))`, which is what `number()` composed; `Schema.FiniteFromString` alone decodes a blank input to `0`. For `number({ optional: true })`, where a blank input means `null`, declare `Schema.Trim.pipe(Schema.decodeTo(emptyAsNull(Schema.NonEmptyString.pipe(Schema.decodeTo(Schema.FiniteFromString)))))` with `emptyAsNull` from `@shivaedev/form/emptyAsNull.ts`. Add `Schema.isGreaterThanOrEqualTo`, `Schema.isLessThanOrEqualTo` or `Schema.isInt` checks to the inner `Schema.FiniteFromString` with `.check(...)` for the old `min`, `max` and `integer` options.
- Remove `NumberOptions` from `@shivaedev/form/field.ts`. Express its `min`, `max` and `integer` options as the Schema checks above, and `optional` as `emptyAsNull`.
- Remove `list` from `@shivaedev/form/field.ts`. Declare a bounded array with `Schema.Array(item).check(Schema.isMaxLength(max))`, adding `Schema.isMinLength(min)` for a minimum.
- Remove `ListOptions` from `@shivaedev/form/field.ts`. Express its `max` and `min` as the `Schema.isMaxLength` and `Schema.isMinLength` checks above.
- Remove `numberInput` from `@shivaedev/form/numberInput.ts`. Bind the field to `<input type="text" inputMode="decimal">` with its `name`, `value` and `onBlur`, and an `onInput` or `onChange` handler that passes `event.currentTarget.value` to the field's `onChange`. Keep a text input: a native number input can erase invalid text before the form receives it, so its Schema feedback cannot show.
- Remove `useList` from `@shivaedev/form/useList.ts`. Read the array with `useField(form, name)`, pass the whole next array to its `onChange` to add, edit or remove items, and read item feedback with `useAtomValue(form.errorAt([name, index]))`.
