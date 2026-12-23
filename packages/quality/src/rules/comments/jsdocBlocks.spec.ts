import { noJsdoc } from "#rules/comments/noJsdoc.ts";
import { VITEST_ENVIRONMENT } from "#test/pragmas.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"src/orders.ts": `/** @license MIT */
/**
 * @license MIT
 * @preserve
 */
/** @license	MIT */
/** Places an order. */ // reported: JSDoc block.
export const place = 1;
/** // reported
 * Cancels an order.
 */
export const cancel = 2;
/** // reported
 * Runs in a browser.
 * @license MIT
 */
/** @licensed by the shop */ // reported
/** ${VITEST_ENVIRONMENT} happy-dom */ // reported
// A line comment.
/* A block comment. */
/**/
export const total = /** @__PURE__ */ make();
/** @ts-expect-error A wrong type. */
`,
};

ruleStory.it(
	"every JSDoc block is reported, except a directive for a tool and a block of nothing but the tags the repository allows",
	[repositoryShows(SHOP)],
	function* ({ check, marked }) {
		yield* check(noJsdoc, { allow: ["@license", "@preserve"] });

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
	},
);
