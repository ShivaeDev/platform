import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Effect, FileSystem, Path } from "effect";
import type { NativeApp, PartName } from "#NativeApp.ts";
import { png } from "#test/png.ts";
import { wav } from "#test/wav.ts";

const ICON = png({ alpha: false });
const MARK = png({ alpha: true });
const LOOK = png({ alpha: true, size: 192 });

// What the application lists itself, linked from this package's own install so it resolves as an application's packages do.
const DEPENDENCIES = {
	"@aparajita/capacitor-secure-storage": createRequire(import.meta.url).resolve("@aparajita/capacitor-secure-storage/package.json"),
	"@capacitor/android": createRequire(import.meta.url).resolve("@capacitor/android/package.json"),
	"@capacitor/app": createRequire(import.meta.url).resolve("@capacitor/app/package.json"),
	"@capacitor/cli": createRequire(import.meta.url).resolve("@capacitor/cli/package.json"),
	"@capacitor/core": createRequire(import.meta.url).resolve("@capacitor/core/package.json"),
	"@capacitor/ios": createRequire(import.meta.url).resolve("@capacitor/ios/package.json"),
	"@shivaedev/platform": join(import.meta.dirname, "../../../platform/package.json"),
	effect: createRequire(import.meta.url).resolve("effect/package.json"),
	vite: createRequire(import.meta.url).resolve("vite/package.json"),
} as const;

function manifestOf(name: string): string {
	return createRequire(import.meta.url).resolve(`${name}/package.json`);
}

const HOISTED_BY_PLATFORM = {
	"@shivaedev/client": join(import.meta.dirname, "../../../client/package.json"),
	"@shivaedev/contract": join(import.meta.dirname, "../../../contract/package.json"),
	"@shivaedev/kit": join(import.meta.dirname, "../../../kit/package.json"),
	"@shivaedev/native": join(import.meta.dirname, "../../package.json"),
	"@shivaedev/push": join(import.meta.dirname, "../../../push/package.json"),
} as const;

export const PART_PLUGINS: Readonly<Record<PartName, string>> = {
	haptics: "@capacitor/haptics",
	push: "@capacitor/push-notifications",
	storeUpdates: "@capawesome/capacitor-app-update",
	tabBar: "@capgo/capacitor-native-navigation",
	updates: "@capgo/capacitor-updater",
};

function packagesOf({ parts = {} }: NativeApp): Readonly<Record<string, string>> {
	const names: readonly PartName[] = ["haptics", "push", "storeUpdates", "tabBar", "updates"];
	const plugins = names.filter((name) => parts[name] !== undefined).map((name) => PART_PLUGINS[name]);
	return { ...DEPENDENCIES, ...Object.fromEntries(plugins.map((name) => [name, manifestOf(name)])) };
}

export const PAGE = `<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
		<title>Notes</title>
	</head>
	<body style="margin: 0; background: #0d1117; color: #f0f6fc; font: 20px system-ui">
		<main style="padding: calc(env(safe-area-inset-top) + 24px) 24px">Notes</main>
		<script type="module" src="/src/main.ts"></script>
	</body>
</html>
`;

const WIDGETS = `import SwiftUI
import WidgetKit

struct Newest: TimelineEntry {
    let date: Date
}

struct Newests: TimelineProvider {
    func placeholder(in context: Context) -> Newest { Newest(date: .now) }

    func getSnapshot(in context: Context, completion: @escaping (Newest) -> Void) { completion(Newest(date: .now)) }

    func getTimeline(in context: Context, completion: @escaping (Timeline<Newest>) -> Void) {
        completion(Timeline(entries: [Newest(date: .now)], policy: .never))
    }
}

@main
struct NotesWidgets: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "newest", provider: Newests()) { entry in Text(entry.date, style: .time) }
            .configurationDisplayName("Newest note")
    }
}
`;

export function declarationOf(app: NativeApp): string {
	return `import { defineNativeApp } from "@shivaedev/native/defineNativeApp.ts";\n\nexport const nativeApp = defineNativeApp(${JSON.stringify(app, undefined, "\t")});\n`;
}

export const writeFiles = Effect.fn("NativeStory.writeFiles")(function* (root: string, files: Readonly<Record<string, Uint8Array | string>>) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	for (const [file, content] of Object.entries(files)) {
		yield* fs.makeDirectory(path.dirname(path.join(root, file)), { recursive: true });
		yield* fs.writeFile(path.join(root, file), typeof content === "string" ? new TextEncoder().encode(content) : content);
	}
});

const link = Effect.fn("NativeStory.link")(function* (root: string, name: string, manifest: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const place = path.join(root, "node_modules", name);
	if (yield* fs.exists(place)) {
		return;
	}
	yield* fs.makeDirectory(path.dirname(place), { recursive: true });
	// Capacitor writes into a plugin, so every application has its own, where pnpm would put it.
	const own = path.join(root, "node_modules/.pnpm", name.replace("/", "+"), "node_modules", name);
	const isPlugin = yield* fs.exists(path.join(path.dirname(manifest), "Package.swift"));
	if (isPlugin) {
		yield* fs.copy(path.dirname(manifest), own);
	}
	yield* fs.symlink(isPlugin ? own : path.dirname(manifest), place);
});

export const writePackages = Effect.fn("NativeStory.writePackages")(function* (root: string, app: NativeApp) {
	const packages = packagesOf(app);
	const dependencies = Object.fromEntries(Object.keys(packages).map((name) => [name, "*"]));
	yield* writeFiles(root, {
		"package.json": `${JSON.stringify({ dependencies, name: "notes", private: true, scripts: { build: "vite build" }, type: "module" }, undefined, "\t")}\n`,
	});
	yield* Effect.forEach(Object.entries({ ...packages, ...HOISTED_BY_PLATFORM }), ([name, manifest]) => link(root, name, manifest), { discard: true });
});

export const addPackage = Effect.fn("NativeStory.addPackage")(function* (root: string, name: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const file = path.join(root, "package.json");
	yield* fs.writeFileString(file, (yield* fs.readFileString(file)).replace('"dependencies": {', `"dependencies": {\n\t\t"${name}": "*",`));
	yield* link(root, name, manifestOf(name));
});

export const putStandInVite = Effect.fn("NativeStory.putStandInVite")(function* (root: string) {
	const path = yield* Path.Path;
	const folder = path.join(root, "node_modules/vite");
	const bin = path.relative(folder, fileURLToPath(import.meta.resolve("#test/standInVite.ts")));
	yield* writeFiles(folder, { "package.json": JSON.stringify({ bin: { vite: bin }, name: "vite" }) });
});

export const putVite = Effect.fn("NativeStory.putVite")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const folder = path.join(root, "node_modules/vite");
	yield* fs.remove(folder, { recursive: true });
	yield* fs.symlink(path.dirname(DEPENDENCIES.vite), folder);
});

export const writeNotesApp = Effect.fn("NativeStory.writeNotesApp")(function* (root: string, app: NativeApp) {
	yield* writePackages(root, app);
	yield* writeFiles(root, {
		"index.html": PAGE,
		"native/chime.wav": wav({ seconds: 1 }),
		"native/dry.png": LOOK,
		"native/icon.png": ICON,
		"native/leaf.png": LOOK,
		"native/mark.png": MARK,
		"native/wet.png": LOOK,
		"native/widgets/NotesWidgets.swift": WIDGETS,
		"src/main.ts": 'document.documentElement.lang = "en";\n',
		"src/nativeApp.ts": declarationOf(app),
	});
});
