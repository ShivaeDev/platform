import { join } from "node:path";
import { Effect, FileSystem } from "effect";
import * as Base64 from "effect/encoding/Base64";
import { bytesOf } from "#fileContent.ts";
import { decodeManifest, manifestJson, type Template, templateText } from "#template.ts";

export const REACT_ENTRY = "src/client/main.tsx";
const MANIFEST = "package.json";
export const LAST_REACT = "0.67.4";
// Everything that a screen is made of, tested with or explained by, and the example that is about its screens.
const SCREENS =
	/^src\/(?:modules\/(?:[^/]+\/)+)?client\/|^src\/modules\/notes\/|(?:^|\/)test-support\/|\.spec\.ts$|^(?:AGENTS\.md|README\.md|components\.json|index\.html|quality\.config\.ts|tsconfig\.json|vite\.config\.ts)$/u;

export const isReactApp = Effect.fn("CreateApp.isReactApp")(function* (target: string, starter: Template) {
	const fs = yield* FileSystem.FileSystem;
	return (yield* fs.exists(join(target, REACT_ENTRY))) && !starter.some(({ path }) => path === REACT_ENTRY);
});

// An app that is older than the last React starter gets its screens, and a younger one has had them.
export const besideScreens = Effect.fn("CreateApp.besideScreens")(function* (before: Template, after: Template, lastReact?: Template) {
	const was = decodeManifest(yield* templateText(lastReact ?? before, MANIFEST));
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
	const beside = after
		.filter(({ path }) => !SCREENS.test(path))
		.map((entry) => (entry.path === MANIFEST ? { ...entry, content: Base64.encode(bytesOf(manifestJson(manifest))) } : entry));
	return {
		after: [...beside, ...(lastReact ?? []).filter(({ path }) => SCREENS.test(path))],
		before: lastReact === undefined ? before.filter(({ path }) => !SCREENS.test(path)) : before,
	};
});
