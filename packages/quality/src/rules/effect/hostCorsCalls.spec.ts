import { hostCors } from "#rules/effect/hostCors.ts";
import { acceptedCorsCalls, namedCorsCall, placedCorsCalls, rejectedCorsCalls } from "#test/corsCalls.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

for (const { code, message, name } of rejectedCorsCalls) {
	ruleStory.it(`effect/host-cors reports ${name}`, [repositoryHas({ content: code, path: "src/routes.ts" })], function* ({ check, messages }) {
		yield* check(hostCors);

		yield* assertThat(yield* messages(), (actual) => actual.toEqual([message]));
	});
}

for (const { code, name } of acceptedCorsCalls) {
	ruleStory.it(`effect/host-cors accepts ${name}`, [repositoryHas({ content: code, path: "src/routes.ts" })], function* ({ check, findings }) {
		yield* check(hostCors);

		yield* assertThat(yield* findings(), (actual) => actual.toEqual([]));
	});
}

for (const { name, path, reported } of placedCorsCalls) {
	ruleStory.it(
		`effect/host-cors in ${name} reports ${reported.length === 0 ? "nothing" : "the call"}`,
		[repositoryHas({ content: namedCorsCall, path })],
		function* ({ check, locations }) {
			yield* check(hostCors);

			yield* assertThat(yield* locations(), (actual) => actual.toEqual(reported));
		},
	);
}
