import { expect } from "vitest";
import { app, documented } from "#starter-published/test-support/app.ts";

app.it(
	"accepts code, prose and tables that import what the published package has: values, types, whole modules and stylesheets",
	[
		documented({
			"docs/framework/add-a-feature.md": [
				"```ts",
				'import { query } from "@shivaedev/contract/operation.ts";',
				'import "@shivaedev/contract/theme.css";',
				"```",
			],
			"packages/contract/README.md": [
				"```ts",
				'import { query as subscribe, type Streaming } from "@shivaedev/contract/operation.ts";',
				'import type { Contract } from "@shivaedev/contract/contract.ts";',
				'import * as keys from "@shivaedev/contract/keys.ts";',
				"```",
				"Narrow a result with `Streaming` from `@shivaedev/contract/operation.ts`.",
				"| `resume.ts` | `resumeSignal` |",
			],
		}),
	],
	function* ({ checksDocumentation }) {
		expect(yield* checksDocumentation()).toBe("passed");
	},
);

app.it(
	"names each import in the documentation that the published packages do not have, with the page that shows it",
	[
		documented({
			"docs/framework/add-a-feature.md": [
				"```ts",
				'import { stream } from "@shivaedev/contract/operation.ts";',
				'import { makeLiveServer } from "@shivaedev/contract/makeLiveServer.ts";',
				'import { query } from "@shivaedev/unpinned/resource.ts";',
				'import "@shivaedev/contract/them.css";',
				'import "@shivaedev/contract/gone.css";',
				"```",
			],
			"packages/contract/README.md": [
				"```ts",
				'import { query, Streaming } from "@shivaedev/contract/operation.ts";',
				"```",
				"Narrow a result with `Streamer` from `@shivaedev/contract/operation.ts`.",
				"| `pause.ts` | `pauseSignal` |",
			],
		}),
	],
	function* ({ checksDocumentation }) {
		const readme = "(packages/contract/README.md)";
		const guide = "(docs/framework/add-a-feature.md)";
		expect((yield* checksDocumentation()).split("\n")).toStrictEqual([
			"Published documentation API check failed:",
			expect.stringContaining(`@shivaedev/contract@0.1.0: import Streaming from @shivaedev/contract/operation.ts ${readme}: `),
			expect.stringContaining(`@shivaedev/contract@0.1.0: import Streamer from @shivaedev/contract/operation.ts ${readme}: `),
			expect.stringContaining(`@shivaedev/contract@0.1.0: import * from @shivaedev/contract/pause.ts ${readme}: `),
			expect.stringContaining(`@shivaedev/contract@0.1.0: import stream from @shivaedev/contract/operation.ts ${guide}: `),
			expect.stringContaining(`@shivaedev/contract@0.1.0: import * from @shivaedev/contract/makeLiveServer.ts ${guide}: `),
			expect.stringContaining(`@shivaedev/contract@0.1.0: import makeLiveServer from @shivaedev/contract/makeLiveServer.ts ${guide}: `),
			expect.stringContaining(`@shivaedev/unpinned@(no pinned version): import * from @shivaedev/unpinned/resource.ts ${guide}: `),
			expect.stringContaining(`@shivaedev/unpinned@(no pinned version): import query from @shivaedev/unpinned/resource.ts ${guide}: `),
			`@shivaedev/contract@0.1.0: import * from @shivaedev/contract/them.css ${guide}: the package exports no such stylesheet`,
			`@shivaedev/contract@0.1.0: import * from @shivaedev/contract/gone.css ${guide}: the package exports ./gone.css but does not contain it`,
		]);
	},
);

app.it(
	"fails when the published types declare a documented value that the module does not have",
	[documented({ "packages/contract/README.md": ["Resume with `resumeToken` from `@shivaedev/contract/resume.ts`."] })],
	function* ({ checksDocumentation }) {
		expect(yield* checksDocumentation()).toContain(
			"Missing published export: @shivaedev/contract@0.1.0: import resumeToken from @shivaedev/contract/resume.ts (packages/contract/README.md)",
		);
	},
);
