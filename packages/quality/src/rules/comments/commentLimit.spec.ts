import { maxPerFile } from "#rules/comments/maxPerFile.ts";
import { VITEST_ENVIRONMENT } from "#test/pragmas.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"src/orders.ts": `/// <reference types="node" />
// @ts-check
// @ts-expect-error The next line proves a type error.
// biome-ignore lint/suspicious/noExplicitAny: a reason
// biome-ignore-end lint/suspicious/noExplicitAny: a reason
// eslint-disable-next-line
// eslint-enable
// prettier-ignore
// oxlint-disable-next-line no-debugger
/* stylelint-disable */
// deno-lint-ignore no-explicit-any
// $FlowFixMe
export const placed = /*#__PURE__*/ make();
export const paid = /* @__PURE__ */ make();
/*#__NO_SIDE_EFFECTS__*/
/* c8 ignore next */
/* v8 ignore next */
/* istanbul ignore next */

// An order is placed once,
// however many people
	// press the button.

// A paid order is final.
export const total = 1; // In cents. // reported: 8 comments against a limit of 2. Delete the one that explains least; do not join them.
// A refund is negative.
/*
 * Shipping starts
 * after payment.
 */
// Bob packs it.
/** ${VITEST_ENVIRONMENT} happy-dom */
/** Alice signs for it. */
`,
	"src/prices.ts": `// Prices are in cents.

/* Taxes are included. */
export const price = 1;
`,
};

ruleStory.it(
	"a file with more than two comments is reported at the third, a run of lines counts once and a directive for a tool does not count",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		const findings = yield* check(maxPerFile);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
		yield* assertThat(findings, (actual, expect) => actual.toEqual([expect.objectContaining({ count: 6, threshold: 2 })]));
	},
);

const LICENSED = {
	"src/license.ts": `/** @license MIT */

/** ${VITEST_ENVIRONMENT} jsdom */ // reported: 1 comment against a limit of 0.
`,
};

ruleStory.it(
	"a repository allows no comment but the tags it names, and cannot raise the limit",
	[repositoryShows(LICENSED)],
	function* ({ check, marked, optionIssues }) {
		yield* check(maxPerFile, { allow: ["@license"], max: 0 });

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(LICENSED));
		yield* assertThat(yield* optionIssues(maxPerFile, { max: 3 }), (actual, expect) => actual.toEqual([expect.stringContaining("max")]));
	},
);
