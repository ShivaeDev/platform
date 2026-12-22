---
"@shivaedev/react": minor
---

### Breaking

- `useCreate` and `useEditor` keep the `fields` and `runtime` of their first render. A changed schema used to replace the form and throw away what the person had typed, so a schema built during render replaced it on every render. When the fields themselves must change, give the component a different React `key`. A changed editor `query` still starts a new form.

### Fixed

- A save that fails in the moment after its form left the screen shows its notice. It used to fail silently.
