import { importsAliased } from "#rules/imports/aliased.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"package.json": '{ "name": "shop", "private": true, "workspaces": ["packages/*"] }',
	"packages/till/dev.ts": `import tests from "./vitest.config.ts"; // reported

export const dev = tests;
`,
	"packages/till/package.json": '{ "name": "@shop/till", "type": "module", "imports": { "#*": "./src/*" } }',
	"packages/till/src/colors.config.ts": "export const colors = [];\n",
	"packages/till/src/prices/format.ts": "export const format = (cents: number) => String(cents);\n",
	"packages/till/src/prices/taxes.ts": "export const taxes = 7;\n",
	"packages/till/src/prices/total.ts": `import { Button } from "../../../ui/src/Button.tsx"; // reported: "../../../ui/src/Button.tsx" is a relative import. It reaches into the workspace package @shop/ui; import it by that name, through a path its package.json "exports" lists.
import { format } from "./format.ts"; // reported: "./format.ts" is a relative import. Import it through a "#…" alias from the "imports" of its package.json, and declare one there if none fits.
import type { Receipt } from "../receipt.ts"; // reported
import { stock } from "../generated/stock.ts"; // reported
import { taxes } from "#prices/taxes.ts";

export { format } from "./format.ts"; // reported
export const print = () => import("../receipt.ts"); // reported
export const total = [Button, format, stock, taxes, "./receipts"] satisfies Receipt;
`,
	"packages/till/src/receipt.spec.ts": `import { vi } from "vitest";

vi.mock("./prices/format.ts", () => ({ format: () => "1.00" })); // reported
vi.doMock("./prices/taxes.ts", () => ({ taxes: 0 })); // reported
export const { total } = await vi.importActual("./prices/total.ts"); // reported
`,
	"packages/till/src/receipt.ts": "export type Receipt = readonly unknown[];\n",
	"packages/till/src/theme.config.ts": `import { colors } from "./colors.config.ts"; // reported
import { rows } from "../../../script/rows.ts"; // reported: "../../../script/rows.ts" is a relative import. Import it through a "#…" alias

export const theme = [colors, rows];
`,
	"packages/till/vitest.config.ts": "export default { test: {} };\n",
	"packages/till/vitest.screens.config.ts": `import base from "./vitest.config.ts";
import { taxes } from "./src/prices/taxes.ts"; // reported

export default { ...base, taxes };
`,
	"packages/ui/package.json": '{ "name": "@shop/ui", "type": "module" }',
	"packages/ui/src/Button.tsx": `import config from "../vitest.config.ts"; // reported

export const Button = config;
`,
	"packages/ui/vitest.config.ts": "export default { test: {} };\n",
	"script/report.ts": `import { rows } from "./rows.ts"; // reported

export const report = rows;
`,
	"script/rows.ts": "export const rows = [];\n",
	"vitest.config.ts": 'export { default } from "./vitest.shared.config.ts";\n',
	"vitest.shared.config.ts": "export default { test: {} };\n",
};

ruleStory.it(
	"a module is imported by a name that stays the same when files move, not by its place next to the importer",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(importsAliased);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
