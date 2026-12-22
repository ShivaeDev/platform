import { testsColocated } from "#rules/test-names/colocated.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"package.json": '{ "name": "shop", "workspaces": ["packages/*"] }',
	"packages/cart/src/cart.ts": "",
	"packages/cart/test/cart.test.ts":
		"// reported: A test sits beside the file it covers, as cart.test.ts beside cart.ts, or as a <behaviour>.spec.ts at the module root",
	"src/cart/__tests__/cart.test.tsx": '// reported: Sits in the test folder "__tests__/".',
	"src/cart/__tests__/helper.ts": "",
	"src/orders/orders.test.ts": "",
	"src/orders/orders.ts": "",
	"src/testing/clock.test.ts": "",
	"src/testing/spec/clock.spec.ts": '// reported: Sits in the test folder "spec/".',
	"src/tests/orders.unit.test.ts": "// reported: as orders.unit.test.ts beside orders.ts, or as a <behaviour>.unit.spec.ts",
	"src/tests/test-support/seed.ts": "",
	"src/vision/test/helper.test.ts": "",
	"src/vision/test/helper.ts": "",
	"tests/smoke/checkout.spec.ts": "",
};

ruleStory.it(
	"a test sits beside the code it covers, not in a folder of tests, unless the config declares that folder as a suite",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(testsColocated, { suites: [{ glob: "tests/smoke/", reason: "This suite covers several modules." }] });

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
