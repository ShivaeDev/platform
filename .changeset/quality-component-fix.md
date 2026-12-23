---
"@shivaedev/quality": patch
---

### Fixed

- `@shivaedev/quality`: `quality fix` no longer empties a component such as `const Card = () => (…)` with its `export` below. Biome's fix put the markup on the line after `return`, so the component returned nothing. `useReactFunctionComponentDefinition` still reports it, and the author writes the function.
