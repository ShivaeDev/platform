---
"@shivaedev/quality": patch
---

### Changed

- `biome/plugin` asks for the name `handleX` only from a function that the component itself writes for an `onX` prop. A function from a hook, a store, an import or a prop, and one at the top level of the module, is passed under its own name: `onClick={toggle}` after `const { toggle } = useSection()`. An app can remove an arrow function or a `handleX` name that only satisfied the rule.
- `biome/lint/style/useNamingConvention` accepts a type parameter that starts with a capital letter, such as `K`, `V`, `S`, `Id` and `TItem`. One in lower case stays refused.
