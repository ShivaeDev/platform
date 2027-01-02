import { Effect } from "effect";
import type { NativeApp } from "#NativeApp.ts";
import { writeFiles, writeNotesApp } from "#test/notesApp.ts";

// The page's entry and the phone's, as the README shows them. Vite fills in the mode, so a web build drops the branch and what it imports.
// The screen they share uses every part, whatever the application declares.
const MAIN = `import { Effect, Layer } from "effect";
import { notesApp } from "./notes.ts";
import "@shivaedev/native/safe-area.css";

if (import.meta.env.MODE === "native") {
	Effect.runFork(Effect.flatMap(Effect.promise(() => import("./native.ts")), ({ startPhone }) => startPhone));
} else {
	Effect.runFork(Layer.launch(notesApp("Notes on the web")));
}
`;

const NOTES = `import { Route } from "effect/ui";
import { makeAuth } from "@shivaedev/client/adapters/makeAuth.ts";
import { connect } from "@shivaedev/client/ui/connect.ts";
import { openApp } from "@shivaedev/client/ui/openApp.ts";
import { page } from "@shivaedev/client/ui/page.ts";
import { pageLink } from "@shivaedev/client/ui/pageLink.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { sessionApp } from "@shivaedev/client/ui/sessionApp.ts";
import { Badge } from "@shivaedev/kit/Badge.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { TabBar } from "@shivaedev/kit/TabBar.ts";
import { lightTap } from "@shivaedev/native/client/lightTap.ts";
import { share } from "@shivaedev/native/client/share.ts";
import { AskForNotifications } from "@shivaedev/native/client/ui/AskForNotifications.ts";
import { Phones } from "@shivaedev/push/generated/Phones.ts";

const NotesRoute = Route.union({ List: Route.make("/"), Missing: Route.make("/*"), Tags: Route.make("/tags") });

function icon(h, shape) {
	return h.svg.attr("viewBox", "0 0 24 24").children(shape);
}

function tabs(h) {
	return TabBar(h, "Sections").children(
		pageLink(h, NotesRoute.List).children(icon(h, h.rect.attrs({ height: "16", width: "16", x: "4", y: "4" })), "Notes", Badge(h, "3")),
		pageLink(h, NotesRoute.Tags).children(icon(h, h.circle.attrs({ cx: "12", cy: "12", r: "8" })), "Tags", Badge(h, "New", { variant: "dot" })),
	);
}

export function notesApp(title, options) {
	function screen(path) {
		return page(path, {
			title,
			view: (h) =>
				h.main(
					title,
					Button(h, "Save note", { runs: send(() => share({ text: "Buy milk" }), {}) }).on("pointerdown", () => lightTap()),
					AskForNotifications(h, { kind: "reminders" }),
					tabs(h),
				),
			who: "anybody",
		});
	}
	const { client } = connect({ phones: Phones });
	const pages = { List: screen("/"), Missing: screen("/*"), Tags: screen("/tags") };
	return openApp(sessionApp(NotesRoute, { auth: makeAuth(options), client, pages }));
}
`;

function phoneEntry({ parts = {} }: NativeApp): string {
	const names = Object.keys(parts);
	const imports = names.map((name) => `import { ${name} } from "@shivaedev/native/client/parts/${name}.ts";\n`).join("");
	const started = names.length === 0 ? "" : `, { ${names.join(", ")} }`;
	return `import { Layer } from "effect";
import { openWithRetry } from "@shivaedev/client/ui/openWithRetry.ts";
${imports}import { startNative } from "@shivaedev/native/client/startNative.ts";
import { nativeApp } from "./nativeApp.ts";
import { notesApp } from "./notes.ts";

export const startPhone = openWithRetry(
	Layer.unwrap(startNative(nativeApp, ({ credential }) => notesApp("Notes on a phone", { credential })${started})),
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
