import { testsFollow } from "#rules/test-names/follow.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const RENDERS = 'import { render } from "@testing-library/react";\n';
const RELOADS = "window.location.reload();\n";

const SHOP = {
	"e2e/checkout.spec.ts": RELOADS,
	"package.json": '{ "name": "shop" }',
	"src/cart/Basket.dom.test.tsx": "document.body.append(basket);\n",
	"src/cart/Basket.test.tsx": `// reported: "Basket.test.tsx" uses the DOM, so it is Basket.dom.test.tsx and runs in the dom project.\n${RENDERS}`,
	"src/cart/Basket.tsx": "",
	"src/cart/Basket.unit.test.tsx": `// reported: so it is Basket.dom.test.tsx, not a unit test, and drives the DOM through the package's story kit\ndocument.title;\n`,
	"src/cart/cart.dom.slow.test.ts": '// reported: has the suffixes ".dom.slow". A test file is <file>[.<modifier>].test.ts beside its file',
	"src/cart/cart.heavy.test.ts": "",
	"src/cart/cart.hydration.test.ts":
		"// reported: An aspect of a module gets its own file in the module's folder, or a .spec, such as cartHydration.spec.ts.",
	"src/cart/cart.lazy-loading.test.tsx": `// reported: or a .spec, such as cartLazyLoading.spec.tsx. // reported: so it is cartLazyLoading.dom.spec.tsx and runs in the dom project.\n${RENDERS}`,
	"src/cart/cart.postgres.test.ts": '// reported: ".postgres" is not a test environment. A test that needs a database',
	"src/cart/cart.spec.ts": "// reported: such as checkoutFlow.spec.ts; a test of cart.ts is cart.test.ts.",
	"src/cart/cart.test.ts": 'import { readInvoice } from "./cart.ts";\n\nconst document = readInvoice();\ndocument.title;\n',
	"src/cart/cart.ts": "",
	"src/cart/cart.typecheck.test.ts": RENDERS,
	"src/cart/cart.unit.dom.test.ts":
		"// reported: a unit test runs without the DOM. Drive the DOM through the package's story kit in cart.dom.test.ts",
	"src/cart/cart.unit.slow.test.ts": '// reported: has the suffixes ".unit.slow"',
	"src/cart/cart.unit.spec.ts": "// reported: such as checkoutFlow.unit.spec.ts; a test of cart.ts is cart.unit.test.ts.",
	"src/cart/cart.unit.test.ts": "",
	"src/cart/checkout-flow.spec.ts": '// reported: "checkout-flow.spec.ts" names its behaviour in camelCase, such as checkoutFlow.spec.ts.',
	"src/cart/checkoutFlow.dom.spec.tsx": RENDERS,
	"src/cart/checkoutFlow.spec.ts": "",
	"src/cart/paymentReturn.spec.ts": `// reported: so it is paymentReturn.dom.spec.ts and runs in the dom project.\n${RELOADS}`,
	"src/cart/prices.postgres.test.ts": `// reported: ".postgres" is not a test environment. // reported: prices.test.ts sits beside prices.ts`,
	"src/cart/totals.test.ts":
		'// reported: "totals.test.ts" follows no file: totals.test.ts sits beside totals.ts in the same folder. A test that covers the folder as a whole is a <behaviour>.spec.ts',
};

ruleStory.it(
	"a test is named after the file or the behaviour it covers and says where it runs, except in a suite the config declares",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(testsFollow, { suites: [{ glob: "e2e/", reason: "This suite covers the whole shop." }] });

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
