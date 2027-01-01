# Declare a boundary

A fence forbids imports that your architecture does not want. Write one when the folders `client` and `server`, which Quality [knows already](https://github.com/ShivaeDev/platform/tree/main/packages/quality#say-where-code-runs), do not say enough. It stands in `quality.fences.config.ts` beside the `package.json` it protects:

```ts
import { fence } from "@shivaedev/quality/imports/fence.ts";
import { external, folders, packages } from "@shivaedev/quality/imports/fences/selectors.ts";

export default [
	fence("ui-never-imports-server")
		.because("The UI ships to browsers.")
		.from(folders("packages/ui/src"))
		.mayNotImport(packages("server"))
		.demonstratedBy({
			illegal: ["packages/ui/src/app.ts", "packages/server/src/db.ts"],
			legal: ["packages/ui/src/app.ts", external("effect")],
		}),
];
```

Paths start at the root of the repository, and `packages("server")` is the workspace package with that name, with or without its scope. The reason is what somebody reads when they run into the fence.

- `mayNotImport` looks at direct imports.
- `mayNotReach` also follows the imports of the imported files. Take it for "this never ends up in the browser".

`files`, `modules` for npm packages, `scopes`, `workspace` and `anything` select too, `anyOf` joins them, and `.except(...)` takes something out: `anything.except(modules("effect"))`.

The two examples prove that the fence says what you mean. The illegal one must cross this fence and no other, the legal one none. The import need not exist, but its files must. Type imports count. Tests and `test-support/` are outside every fence.
