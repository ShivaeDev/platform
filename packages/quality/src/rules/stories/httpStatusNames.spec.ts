import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { namedValues } from "#rules/stories/namedValues.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat, withMatchers } from "#testing/assertThat.ts";
import { inStory } from "#testing/storySpecFiles.ts";

const SPEC = "src/orders.spec.ts";

const STATUS_NAMES = 'import * as HttpStatus from "effect/http/HttpStatus" and use HttpStatus.fromLiteral("NotFound")';

for (const assertion of [
	"expect(response.status).toBe(404);",
	'expect.soft((response["status"])).not.toBe((+500));',
	"expect(statuses).toHaveLength(1);",
]) {
	ruleStory.it(
		`tests/named-values reports ${assertion} in a spec and points to Effect's HttpStatus names`,
		[repositoryHas({ content: inStory(assertion), path: SPEC })],
		function* ({ check, locations, messages }) {
			yield* check(namedValues);

			yield* withMatchers((expect) =>
				outcomes([
					["advice", () => messages(), [expect.stringContaining(STATUS_NAMES)]],
					["locations", () => locations(), [`${SPEC}:2`]],
				]),
			);
		},
	);
}

for (const assertion of ["expect(exitCode).toBe(1);", 'expect.soft(process["exitCode"]).not.toBe(-1);']) {
	ruleStory.it(
		`tests/named-values accepts the process exit code literal in ${assertion}`,
		[repositoryHas({ content: inStory(assertion), path: SPEC })],
		function* ({ check }) {
			yield* assertThat(yield* check(namedValues), (actual) => actual.toEqual([]));
		},
	);
}
