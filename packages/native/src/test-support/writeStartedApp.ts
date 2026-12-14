import { Effect } from "effect";
import type { NativeApp } from "#NativeApp.ts";
import { writeFiles, writeNotesApp } from "#test/notesApp.ts";

// The page's entry and the phone's, as the README shows them. Vite fills in the mode, so a web build drops the branch and what it imports.
const MAIN = `import { Effect } from "effect";

if (import.meta.env.MODE === "native") {
	Effect.runFork(Effect.flatMap(Effect.promise(() => import("./native.ts")), ({ startPhone }) => startPhone));
} else {
	document.body.append("Notes on the web");
}
`;

const NATIVE = `import { Effect } from "effect";
import { startNative } from "@shivaedev/native/client/startNative.ts";
import { nativeApp } from "./nativeApp.ts";
import "@shivaedev/native/safe-area.css";

export const startPhone = startNative(nativeApp, () => document.body.append("Notes on a phone")).pipe(
	Effect.catchTag("NativeStartFailed", ({ message }) => Effect.sync(() => document.body.append(message))),
	Effect.andThen(Effect.never),
	Effect.scoped,
);
`;

// The application runs this repository's sources, because the packages are not built here.
const VITE_CONFIG = `export default { resolve: { conditions: ["@shivaedev/source", "module", "browser", "development|production"] } };
`;

export const writeStartedApp = Effect.fn("NativeStory.writeStartedApp")(function* (root: string, app: NativeApp) {
	yield* writeNotesApp(root, app);
	yield* writeFiles(root, { "src/main.ts": MAIN, "src/native.ts": NATIVE, "vite.config.js": VITE_CONFIG });
});
