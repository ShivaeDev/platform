import type { Rule } from "#rule.ts";
import { noBanner } from "#rules/comments/noBanner.ts";
import { noEnvironmentPragma } from "#rules/comments/noEnvironmentPragma.ts";
import { noLineReference } from "#rules/comments/noLineReference.ts";
import { noPrReference } from "#rules/comments/noPrReference.ts";
import { noTodo } from "#rules/comments/noTodo.ts";
import { JEST_ENVIRONMENT, VITEST_ENVIRONMENT } from "#test/pragmas.ts";
import { repositoryShows, ruleStory } from "#test/ruleStory.ts";
import type { AnnotatedFiles } from "#testing/annotatedFiles.ts";
import { assertThat } from "#testing/assertThat.ts";

const LINES = {
	"src/orders.ts": `// see src/orders.ts:42 // reported: Refers to a line: "src/orders.ts:42".
// thrown from view.tsx:12:5 // reported: "view.tsx:12"
// matches config.json#L10 // reported: "config.json#L10"
// line 42 sets it // reported: "line 42"
/* Lines 10-20 parse the header */ // reported: "Lines 10"
// one line of output
// keeps 150 lines
// listens on example.com:8080
// within max-lines 150
// runs at 10:30
`,
};

const HISTORY = {
	"src/orders.ts": `// fixed in #1234 // reported: Refers to a pull request or issue: "#1234".
// see PR 56 // reported: "PR 56"
// since PR #7 // reported: "PR #7"
// works around issue 12 // reported: "issue 12"
// https://github.com/acme/app/pull/9 // reported: "/pull/9"
// https://gitlab.com/acme/app/-/issues/3 // reported: "/issues/3"
// GH-44 // reported: "GH-44"
// the #private field
// encodes &#169; as an entity
// https://example.com/docs#3
// version 1.2.3
// step 2
`,
};

const BANNERS = {
	"src/orders.ts": `// --- // reported: Banner or divider: "---".
// ===== Helpers ===== // reported: "====="
// ─── Setup ─── // reported: "───"
// === Helpers // reported: "==="
// Setup *** // reported: "***"
/* ********** */ // reported: "**********"
//#region Setup // reported: "#region"
// #endregion // reported: "#endregion"
/** // reported: "-------"
 * Parsing
 * -------
 */
// -- Helpers
// Setup **
// a === b
// maps a -> b
// pass --flag
/**
 * A plain doc.
 */
// ends with a path a/b
/*#__PURE__*/
/*#__NO_SIDE_EFFECTS__*/
`,
};

const UNFINISHED = {
	"src/legacy.mjs": `// TODO // reported
`,
	"src/orders.ts": `export const place = 1; // TODO: later // reported: Marks unfinished work: "TODO".
/* // reported: "FIXME"
 * FIXME
 */
/* XXX */ // reported: "XXX"
/** @todo split this */ // reported: "@todo"
// a todo list
// TODOS are tracked elsewhere
// sizes up to XXXL
export const line = "// TODO";
export const block = '/* TODO */';
export const slashes = /\\/\\/ TODO/;
export const opening = /[/*]TODO/;
export const text = \`// TODO \${
	place /* TODO */ // reported
} /* TODO */\`;
`,
	"src/types.d.mts": `// TODO
`,
	"src/types.d.ts": `/** TODO */
// TODO
`,
	"src/view.tsx": `export const View = () => (
	<p>
		// TODO
		{/* TODO */} // reported
	</p>
);
`,
};

const ENVIRONMENTS = {
	"src/orders.test.ts": `// ${VITEST_ENVIRONMENT} happy-dom // reported: "${VITEST_ENVIRONMENT}". Name the file *.dom.test.ts
/** ${VITEST_ENVIRONMENT} jsdom */ // reported: "${VITEST_ENVIRONMENT}"
/** // reported: "${VITEST_ENVIRONMENT}-options"
 * ${VITEST_ENVIRONMENT}-options {}
 */
// ${JEST_ENVIRONMENT} node // reported: "${JEST_ENVIRONMENT}"
// runs where ${VITEST_ENVIRONMENT} would have pointed
// @vitest is the runner
/** @jsxImportSource preact */
`,
};

const EXAMPLES: ReadonlyArray<readonly [string, Rule<string, undefined>, AnnotatedFiles]> = [
	["a comment names no line of a file, because the next edit moves it", noLineReference, LINES],
	["a comment names no pull request or issue, because the code has to stand without the link", noPrReference, HISTORY],
	["a comment draws no banner, divider or region", noBanner, BANNERS],
	["a comment holds no TODO, and one in a string, in the text of a page or in a declaration file is no comment", noTodo, UNFINISHED],
	["a test takes its environment from its name and not from a pragma", noEnvironmentPragma, ENVIRONMENTS],
];

for (const [claim, rule, example] of EXAMPLES) {
	ruleStory.it(claim, [repositoryShows(example)], function* ({ check, marked }) {
		yield* check(rule);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(example));
	});
}
