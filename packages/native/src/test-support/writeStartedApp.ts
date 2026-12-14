import { Effect } from "effect";
import type { NativeApp } from "#NativeApp.ts";
import { writeFiles, writeNotesApp } from "#test/notesApp.ts";

// The page's entry and the phone's, as the README shows them. Vite fills in the mode, so a web build drops the branch and what it imports.
// The screen they share uses both parts, whatever the application declares.
const MAIN = `import { Effect } from "effect";
import { showNotes } from "./notes.ts";

if (import.meta.env.MODE === "native") {
	Effect.runFork(Effect.flatMap(Effect.promise(() => import("./native.ts")), ({ startPhone }) => startPhone));
} else {
	showNotes("Notes on the web");
}
`;

const NOTES = `import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { lightTap } from "@shivaedev/native/client/lightTap.ts";
import { storeUpdate, updateFromStore } from "@shivaedev/native/client/storeUpdate.ts";

export function showNotes(title) {
	const registry = AtomRegistry.make();
	const save = document.createElement("button");
	save.textContent = "Save note";
	save.onclick = lightTap;
	const update = document.createElement("button");
	update.onclick = () => registry.set(updateFromStore, undefined);
	registry.mount(updateFromStore);
	registry.subscribe(storeUpdate, ({ status }) => { update.textContent = status; }, { immediate: true });
	document.body.append(title, save, update);
}
`;

function phoneEntry({ parts = {} }: NativeApp): string {
	const names = Object.keys(parts);
	const imports = names.map((name) => `import { ${name} } from "@shivaedev/native/client/parts/${name}.ts";\n`).join("");
	const started = names.length === 0 ? "" : `, { ${names.join(", ")} }`;
	return `import { Effect } from "effect";
${imports}import { startNative } from "@shivaedev/native/client/startNative.ts";
import { nativeApp } from "./nativeApp.ts";
import { showNotes } from "./notes.ts";
import "@shivaedev/native/safe-area.css";

export const startPhone = startNative(nativeApp, () => showNotes("Notes on a phone")${started}).pipe(
	Effect.catchTag("NativeStartFailed", ({ message }) => Effect.sync(() => document.body.append(message))),
	Effect.andThen(Effect.never),
	Effect.scoped,
);
`;
}

// The application runs this repository's sources, because the packages are not built here.
const VITE_CONFIG = `export default { resolve: { conditions: ["@shivaedev/source", "module", "browser", "development|production"] } };
`;

export const writeStartedApp = Effect.fn("NativeStory.writeStartedApp")(function* (root: string, app: NativeApp) {
	yield* writeNotesApp(root, app);
	yield* writeFiles(root, { "src/main.ts": MAIN, "src/native.ts": phoneEntry(app), "src/notes.ts": NOTES, "vite.config.js": VITE_CONFIG });
});
