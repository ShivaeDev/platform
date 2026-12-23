import { noTestCode } from "#rules/imports/noTestCode.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"package.json": '{ "name": "shop", "private": true, "workspaces": ["packages/*"] }',
	"packages/till/package.json":
		'{ "name": "@shop/till", "type": "module", "exports": { "./*": "./src/*" }, "imports": { "#*": "./src/*" }, "scripts": { "dev": "node script/dev.ts" } }',
	"packages/till/script/dev.ts": `import { tea } from "#test-support/tea.ts";

export const shown = tea;
`,
	"packages/till/src/order.spec.ts": `import { tea } from "#test-support/tea.ts";

export const ordered = tea;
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

ruleStory.it("what ships does not carry test code with it", [repositoryShows(SHOP)], function* ({ check, marked }) {
	yield* check(noTestCode);

	yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
});
