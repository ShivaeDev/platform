---
"@shivaedev/form": patch
---

### Fixed

- `@shivaedev/form`: A form whose payload has a field of `Schema.Any` saves by itself again, where the compiler had asked for a save button because of days that the form doesn't have. Such a field is no longer taken for a yes or no: drawn without `.draw` it says "No control fits this by itself", and a form that doesn't draw it asks the page for its value. If that error is new, the value was missing in what the form sent.
