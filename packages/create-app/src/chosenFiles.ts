import { Effect } from "effect";
import * as Base64 from "effect/encoding/Base64";
import { CreateAppError } from "#CreateAppError.ts";
import { bytesOf, textOf } from "#fileContent.ts";
import type { Template } from "#template.ts";

const rewrittenMinimalFiles = new Set([
	"src/admin/foundation.ts",
	"src/admin/modules.ts",
	"src/server/modules.ts",
	"src/server/workerModules.ts",
	"src/client/modules.ts",
]);

export const entryText = Effect.fn("CreateApp.entryText")(function* (entry: Template[number]) {
	return textOf(
		yield* Effect.fromResult(Base64.decode(entry.content)).pipe(
			Effect.mapError((cause) => new CreateAppError({ message: `Failed to render template file ${entry.path}` }, { cause })),
		),
	);
});

export const chosenFiles = Effect.fn("CreateApp.chosenFiles")(function* (template: Template, minimal: boolean) {
	const minimalManifest = template.find((entry) => entry.path === "package.minimal.json");
	const files = template.filter((entry) => entry.path !== "package.minimal.json");
	if (!minimal) {
		return files;
	}
	return yield* Effect.forEach(
		files.filter((entry) => !entry.path.startsWith("src/modules/notes/")),
		Effect.fnUntraced(function* (entry: Template[number]): Effect.fn.Return<Template[number], CreateAppError> {
			if (entry.path === "package.json" && minimalManifest !== undefined) {
				return { ...entry, content: minimalManifest.content };
			}
			// Updates must reconstruct historical minimal files exactly to recognize unmodified deletions.
			if (!rewrittenMinimalFiles.has(entry.path)) {
				return entry;
			}
			const source = (yield* entryText(entry))
				.replace(/^import .* from "#modules\/notes\/.*";\n/gmu, "")
				.replace(/,?\s*\b(?:noteQueue|notesModule|notesRegistration|notesWorker)\b/gu, "");
			return { ...entry, content: Base64.encode(bytesOf(source)) };
		}),
	);
});
