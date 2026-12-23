import { noJsdoc } from "#rules/comments/noJsdoc.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { VITEST_ENVIRONMENT } from "#test/VitestEnvironment.ts";
import { assertThat } from "#testing/assertThat.ts";

const SHOP = {
	"src/orders.ts": `/** Places an order. */ // reported: JSDoc block.
export const place = 1;
/** // reported
 * Cancels an order.
 */
export const cancel = 2;
/** // reported
 * Runs in a browser.
 * ${VITEST_ENVIRONMENT} jsdom
 */
/** ${VITEST_ENVIRONMENT} happy-dom */ // reported
// A line comment.
/* A block comment. */
/**/
export const total = /** @__PURE__ */ make();
/** @ts-expect-error A wrong type. */
`,
};

ruleStory.it("every JSDoc block is reported, except a directive for a tool", [repositoryShows(SHOP)], function* ({ check, marked }) {
	yield* check(noJsdoc);

	yield* assertThat(yield* marked(), (actual) => actual.toEqual(SHOP));
});
