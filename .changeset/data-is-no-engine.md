---
"@shivaedev/quality": patch
---

### Changed

- `tests/story-engine` accepts a call to a `make`, `create` or `build` function that returns only data, such as `createInitialState()` or `makeTokenKey(word)`. One that returns anything with a method, such as an engine, a layer, an Effect or a promise, stays reported. For a component test that ignores its kit, the message now asks for a verb that renders the component, because the `.unit` file it named before refuses the DOM.
