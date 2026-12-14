import { unusedCode } from "#rules/unusedCode.ts";
import { phoneApp } from "#test/phoneApp.ts";
import { ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

for (const projects of ["without its generated projects", "with its generated projects"] as const) {
	ruleStory.it(
		`code/unused in a phone app's checkout ${projects} accepts the companions of the modules it imports and a plugin with native code alone, and reports every other Capacitor plugin and an unused package without page code`,
		phoneApp(projects === "with its generated projects"),
		function* ({ check, findings }) {
			yield* check(unusedCode);

			yield* assertThat(
				(yield* findings()).map(({ file, subject }) => ({ file, subject })),
				(actual) =>
					actual.toEqual([
						{ file: "package.json", subject: "dependencies:@capacitor/camera" },
						{ file: "package.json", subject: "dependencies:@capacitor/haptics" },
						{ file: "package.json", subject: "dependencies:@notes/icons" },
						{ file: "package.json", subject: "dependencies:@notes/share-sheet" },
					]),
			);
		},
	);
}
