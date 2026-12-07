---
"@shivaedev/form": minor
---

### Breaking

- `useField` binds a `Schema.Redacted` field as its plain value: `value` is the unwrapped input and `onChange` wraps what it receives with `Redacted.make`, keeping the schema's `label`, while the form's state and submission keep the field `Redacted`. To migrate, replace `value={Redacted.value(field.value)}` with `value={field.value}` and `onChange={(event) => field.onChange(Redacted.make(event.target.value))}` with `onChange={(event) => field.onChange(event.target.value)}`.

### Added

- A form exposes the `schema` it was made with.
