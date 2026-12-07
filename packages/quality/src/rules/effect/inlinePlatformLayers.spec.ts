import { inlinePlatformProvide } from "#rules/effect/inlinePlatformProvide.ts";
import { acceptedInlineProvides, exemptInlineProvides, rejectedInlineProvides } from "#test/inlineProvides.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

for (const { code, message, name } of rejectedInlineProvides) {
	ruleStory.it(
		`effect/inline-platform-provide reports ${name}`,
		[repositoryHas({ content: code, path: "src/platform.ts" })],
		function* ({ check, messages }) {
			yield* check(inlinePlatformProvide);

			yield* assertThat(yield* messages(), (actual) => actual.toEqual([message]));
		},
	);
}

for (const { code, name } of acceptedInlineProvides) {
	ruleStory.it(
		`effect/inline-platform-provide accepts ${name}`,
		[repositoryHas({ content: code, path: "src/platform.ts" })],
		function* ({ check, findings }) {
			yield* check(inlinePlatformProvide);

			yield* assertThat(yield* findings(), (actual) => actual.toEqual([]));
		},
	);
}

for (const { content, name, path } of exemptInlineProvides) {
	ruleStory.it(`effect/inline-platform-provide leaves ${name} unchecked`, [repositoryHas({ content, path })], function* ({ check, findings }) {
		yield* check(inlinePlatformProvide);

		yield* assertThat(yield* findings(), (actual) => actual.toEqual([]));
	});
}

ruleStory.it(
	"effect/inline-platform-provide reports the inline provide at its line",
	[repositoryHas({ content: rejectedInlineProvides[0]?.code ?? "", path: "src/platform.ts" })],
	function* ({ check, locations }) {
		yield* check(inlinePlatformProvide);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(["src/platform.ts:4"]));
	},
);
