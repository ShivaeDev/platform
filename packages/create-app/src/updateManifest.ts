import { join } from "node:path";
import { Console, Effect, FileSystem, Schema } from "effect";
import { commandOutput } from "@shivaedev/command/runCommand.ts";
import { mergeManifest } from "#mergeManifest.ts";
import { type Template, templateText } from "#template.ts";

const MANIFEST = "package.json";
const decode = Schema.decodeUnknownEffect(Schema.fromJsonString(Schema.Record(Schema.String, Schema.Unknown)));

export function withoutManifest(template: Template) {
	return template.filter((entry) => entry.path !== MANIFEST);
}

export const updateManifest = Effect.fn("CreateApp.updateManifest")(function* (target: string, before: Template, after: Template) {
	const fs = yield* FileSystem.FileSystem;
	const path = join(target, MANIFEST);
	const app = yield* decode(yield* fs.readFileString(path));
	const { kept, manifest } = mergeManifest(
		yield* decode(yield* templateText(before, MANIFEST)),
		app,
		yield* decode(yield* templateText(after, MANIFEST)),
	);
	yield* fs.writeFileString(path, `${JSON.stringify(manifest, null, "\t")}\n`);
	yield* commandOutput("git", ["add", "--", MANIFEST], { cwd: target });
	if (kept.length > 0) {
		yield* Console.log(`package.json keeps what you changed here. The starter now has:\n${kept.join("\n")}`);
	}
});
