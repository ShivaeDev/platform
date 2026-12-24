---
"@shivaedev/form": minor
---

### Breaking

- `useDirty` is gone. Write `useAtomValue(form.dirty)` with `useAtomValue` from `@effect/atom-react`.
- `emptyAsNull` is gone. An app that uses it copies the function into its own code:

  ```ts
  export function emptyAsNull<TSchema extends Schema.Constraint & Schema.Top>(inner: TSchema) {
  	return Schema.Union([Schema.Literal(""), inner]).pipe(
  		Schema.decodeTo(Schema.NullOr(Schema.toType(inner)), {
  			decode: SchemaGetter.transform((value) => (value === "" ? null : value)),
  			encode: SchemaGetter.transform((value) => (value === null ? "" : value)),
  		}),
  	);
  }
  ```
