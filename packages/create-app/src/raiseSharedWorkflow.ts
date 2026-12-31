import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import { readIfThere } from "#readIfThere.ts";
import { type Template, templateText } from "#template.ts";

const WORKFLOW = ".github/workflows/ci.yml";
const SHARED = /ShivaeDev\/platform\/\.github\/workflows\/app-ci\.yml@\S+/iu;

export const raiseSharedWorkflow = Effect.fn("CreateApp.raiseSharedWorkflow")(function* (target: string, current: Template) {
	const [released] = SHARED.exec(yield* templateText(current, WORKFLOW)) ?? [];
	const source = yield* readIfThere(join(target, WORKFLOW));
	const raised = released === undefined ? source : source.replace(SHARED, released);
	if (raised !== source) {
		const fs = yield* FileSystem.FileSystem;
		yield* fs.writeFileString(join(target, WORKFLOW), raised);
		yield* commandOutput("git", ["add", "--", WORKFLOW], { cwd: target });
	}
});
