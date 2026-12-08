---
"@shivaedev/form": minor
---

### Breaking

- Remove `number` from `@shivaedev/form/field.ts`. Declare a numeric input field with native Schema, such as `Schema.FiniteFromString` with `Schema.isGreaterThanOrEqualTo`, `Schema.isLessThanOrEqualTo` or `Schema.isInt` checks, and wrap it in `emptyAsNull` from `@shivaedev/form/emptyAsNull.ts` when a blank input means `null`.
- Remove `NumberOptions` from `@shivaedev/form/field.ts`. Express its `min`, `max` and `integer` options as the Schema checks above, and `optional` as `emptyAsNull`.
- Remove `list` from `@shivaedev/form/field.ts`. Declare a bounded array with `Schema.Array(item).check(Schema.isMaxLength(max))`, adding `Schema.isMinLength(min)` for a minimum.
- Remove `ListOptions` from `@shivaedev/form/field.ts`. Express its `max` and `min` as the `Schema.isMaxLength` and `Schema.isMinLength` checks above.
- Remove `numberInput` from `@shivaedev/form/numberInput.ts`. Pass the field's `name`, `value` and `onBlur` to a text input, with an `onInput` or `onChange` handler that passes `event.currentTarget.value` to the field's `onChange`.
- Remove `useList` from `@shivaedev/form/useList.ts`. Read the array with `useField(form, name)`, pass the whole next array to its `onChange` to add, edit or remove items, and read item feedback with `useAtomValue(form.errorAt([name, index]))`.
