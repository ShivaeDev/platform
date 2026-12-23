import { noInline } from "#rules/suppressions/noInline.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const EXPECTED_ERROR = "// @ts-expect-error The types reject it.\n";

const REPORTED_ERROR = '// @ts-expect-error The types reject it. // reported: "@ts-expect-error"\n';

const SHOP = {
	"src/legacy.css": `a::after {
	content: "/* biome-ignore */";
	/* biome-ignore lint/complexity/noImportantStyles: overrides a vendor */ // reported: "biome-ignore"
	color: red !important;
	background: url(http://example.com/x.png); // biome-ignore lint: plain CSS has no line comment
}
`,
	"src/legacy.d.ts": `// @ts-nocheck // reported: "@ts-nocheck"
export declare const a: number;
`,
	"src/legacy.scss": `// stylelint-disable-next-line color-named // reported: "stylelint-disable-next-line"
a { color: red; background: url(//cdn.example.com/a.png); }
`,
	"src/orders.ts": `// biome-ignore lint/suspicious/noExplicitAny: legacy // reported: Suppresses a check: "biome-ignore".
// biome-ignore-all lint/style: generated // reported: "biome-ignore-all"
// biome-ignore-start lint/style: generated // reported: "biome-ignore-start"
/* biome-ignore format: aligned table */ // reported: "biome-ignore"
// @ts-expect-error The types reject it. // reported: "@ts-expect-error"
/// @ts-ignore // reported: "@ts-ignore"
// @ts-nocheck // reported: "@ts-nocheck"
/** @ts-expect-error */ // reported: "@ts-expect-error"
/* // reported: "@ts-ignore"
 * Explained.
 * @ts-ignore
 */
// eslint-disable-next-line no-console // reported: "eslint-disable-next-line"
// eslint-disable-line // reported: "eslint-disable-line"
/* eslint-disable */ // reported: "eslint-disable"
/* eslint no-console: "off" */ // reported: "eslint no-console"
// oxlint-disable-next-line no-debugger // reported: "oxlint-disable-next-line"
// deno-lint-ignore no-explicit-any // reported: "deno-lint-ignore"
// deno-lint-ignore-file // reported: "deno-lint-ignore-file"
// tslint:disable-next-line // reported: "tslint:disable"
// prettier-ignore // reported: "prettier-ignore"
// $FlowFixMe[incompatible-type] // reported: "$FlowFixMe"
// @noflow // reported: "@noflow"
export const placed = f(); // @ts-ignore // reported: "@ts-ignore"

export const line = "// @ts-ignore";
export const template = \`/* biome-ignore lint: x */\`;
export const pattern = /\\/\\/ eslint-disable/;
// Never add a biome-ignore here.
// biome-ignore-end
// eslint-enable
// @ts-check
/* eslint is not used in this repository. */
// eslint no-console: "off"
/* c8 ignore next */
/* v8 ignore next */
/* istanbul ignore next */
export const pure = /*#__PURE__*/ make();
/// <reference types="node" />
`,
	"src/view.tsx": `export const View = () => (
	<div>
		{/* biome-ignore lint/a11y/useAltText: decorative */} // reported: "biome-ignore"
		<img />
	</div>
);
`,
	"test/api.test.ts": REPORTED_ERROR,
	"test/api.typecheck.test.ts": `${EXPECTED_ERROR}// @ts-ignore // reported: "@ts-ignore"
// biome-ignore lint: x // reported: "biome-ignore"
`,
	"test/api.typecheck.ts": REPORTED_ERROR,
	"test/apiFlow.typecheck.spec.ts": EXPECTED_ERROR,
	"test/mytypecheck.spec.ts": REPORTED_ERROR,
	"test/mytypecheck.test.ts": REPORTED_ERROR,
	"test/typecheck.test.tsx": EXPECTED_ERROR,
};

ruleStory.it(
	"no comment silences a check in code or a stylesheet, except @ts-expect-error in a type test",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(noInline);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
