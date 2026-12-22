import { noTestCode } from "#rules/imports/noTestCode.ts";
import { repositoryLinks, repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"package.json": '{ "name": "shop", "private": true, "workspaces": ["packages/*"] }',
	"packages/staging/package.json": '{ "name": "@shop/staging", "private": true, "exports": { "./*": "./src/*" } }',
	"packages/staging/src/filledShop.ts": `import { tea } from "@shop/till/test-support/tea.ts";

export const filledShop = [tea];
`,
	"packages/till/dev.ts": `import { filledShop } from "@shop/staging/filledShop.ts";

export const shown = filledShop;
`,
	"packages/till/package.json":
		'{ "name": "@shop/till", "type": "module", "exports": { "./*": "./src/*" }, "imports": { "#*": "./src/*" }, "scripts": { "dev": "node dev.ts" } }',
	"packages/till/src/order.spec.ts": `import { filledShop } from "@shop/staging/filledShop.ts";
import { tea } from "#test-support/tea.ts";

export const ordered = [filledShop, tea];
`,
	"packages/till/src/order.ts": `import { tea } from "#test-support/tea.ts"; // reported: Imports test code through "#test-support/tea.ts". Move the shared code into a production module and import it from both production and tests.
import type { ordered } from "#order.spec.ts"; // reported
import { priceOf } from "#price.ts";
import postgres from "postgres";

export const order = [tea, priceOf, postgres] satisfies typeof ordered;
`,
	"packages/till/src/price.ts": "export const priceOf = () => 1;\n",
	"packages/till/src/test-support/tea.ts": `import { priceOf } from "#price.ts";

export const tea = priceOf();
`,
};

ruleStory.it(
	"what ships does not carry test code with it",
	[
		repositoryShows(SHOP),
		repositoryLinks("node_modules/@shop/staging", "../../packages/staging"),
		repositoryLinks("node_modules/@shop/till", "../../packages/till"),
	],
	function* ({ check, marked }) {
		yield* check(noTestCode);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
