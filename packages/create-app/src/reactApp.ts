import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import * as Base64 from "effect/encoding/Base64";
import { bytesOf } from "#fileContent.ts";
import { decodeManifest, manifestJson, type Template, templateText } from "#template.ts";

const ENTRY = "src/client/main.tsx";
const MANIFEST = "package.json";
// Everything that a screen is made of, tested with or explained by.
const SCREENS =
	/^src\/(?:modules\/(?:[^/]+\/)+)?client\/|(?:^|\/)test-support\/|\.dom\.spec\.ts$|^(?:AGENTS\.md|README\.md|components\.json|index\.html|quality\.config\.ts|tsconfig\.json|vite\.config\.ts)$/u;

// An app from before the starter drew with Effect UI keeps its React screens for as long as it has them.
export const isReactApp = Effect.fn("CreateApp.isReactApp")(function* (target: string, starter: Template) {
	const fs = yield* FileSystem.FileSystem;
	return (yield* fs.exists(join(target, ENTRY))) && !starter.some(({ path }) => path === ENTRY);
});

export const besideScreens = Effect.fn("CreateApp.besideScreens")(function* (before: Template, after: Template) {
	const was = decodeManifest(yield* templateText(before, MANIFEST));
	const now = decodeManifest(yield* templateText(after, MANIFEST));
	function keeping(field: "dependencies" | "devDependencies" | "imports" | "scripts") {
		return Object.fromEntries(Object.entries(was[field]).map(([name, value]) => [name, now[field][name] ?? value]));
	}
	const manifest = {
		...now,
		dependencies: keeping("dependencies"),
		devDependencies: keeping("devDependencies"),
		imports: keeping("imports"),
		quality: was.quality,
		scripts: keeping("scripts"),
	};
	return {
		after: after.flatMap((entry) => {
			if (entry.path === MANIFEST) {
				return [{ ...entry, content: Base64.encode(bytesOf(manifestJson(manifest))) }];
			}
			return SCREENS.test(entry.path) ? [] : [entry];
		}),
		before: before.filter(({ path }) => !SCREENS.test(path)),
	};
});
