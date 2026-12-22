---
"@shivaedev/quality": minor
---

### Breaking

- `react/jsx-conditionals` reports a ternary, `&&`, `||` or `??` that has JSX as one of its results wherever it stands, no longer only in a JSX child: `const alert = failed && <Alert />`, `return ready ? <Page /> : null` and a chart formatter's `value ? <b>{value}</b> : null` are findings now, and so is JSX assigned to an existing variable. Extract a component that receives the data, decides with an `if` and an early return, and returns `null` when there is nothing to show.
- `quality fix --rule react/jsx-conditionals` is gone; repair the findings by hand. `quality fix --rule files/ascii` stays.
