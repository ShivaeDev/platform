import { repositoryHas } from "#test/ruleStory.ts";
import type { SeedFile } from "#testing/adapters/tree.ts";

const PLUGIN = { capacitor: { android: { src: "android" } } };

const PACKAGES = {
	"@capacitor/android": {},
	"@capacitor/app": PLUGIN,
	"@capacitor/camera": PLUGIN,
	"@capacitor/cli": {},
	"@capacitor/haptics": PLUGIN,
	"@shivaedev/native": {
		companions: {
			"./client/parts/haptics.ts": ["@capacitor/haptics"],
			"./defineNativeApp.ts": ["@capacitor/android", "@capacitor/app", "@capacitor/cli"],
		},
		exports: { "./*.ts": "./*.js" },
		peerDependencies: { "@capacitor/android": "*", "@capacitor/app": "*", "@capacitor/cli": "*", "@capacitor/haptics": "*" },
	},
	"@shivaedev/platform": { dependencies: { "@shivaedev/native": "*" }, exports: { "./package.json": "./package.json" } },
};

// The app's own plugins, beside it in the repository.
const OWN_PLUGINS = {
	"@notes/share-sheet": { ...PLUGIN, exports: { ".": "./src/index.ts" } },
	"@notes/widget": PLUGIN,
};

const { "@shivaedev/native": _, ...listed } = { ...PACKAGES, ...OWN_PLUGINS };

const GENERATED: readonly SeedFile[] = [
	{ content: '{"webDir":"dist"}', path: "capacitor.config.json" },
	{ content: "", path: "android/capacitor.settings.gradle" },
];

// An app that gets the phone package through the platform and imports its declaration and no part.
export function phoneApp(generated: boolean) {
	return [
		repositoryHas(
			{ content: "node_modules/\nandroid/\ncapacitor.config.json\n", path: ".gitignore" },
			{
				content: JSON.stringify({
					dependencies: Object.fromEntries(Object.keys(listed).map((name) => [name, "*"])),
					name: "notes",
					scripts: { start: "node src/main.ts" },
					type: "module",
				}),
				path: "package.json",
			},
			{ content: 'import { defineNativeApp } from "@shivaedev/native/defineNativeApp.ts"; defineNativeApp();', path: "src/main.ts" },
			{ content: "export function defineNativeApp() {}", path: "node_modules/@shivaedev/native/defineNativeApp.js" },
			...Object.entries(PACKAGES).map(([name, fields]) => ({
				content: JSON.stringify({ main: "index.js", name, ...fields }),
				path: `node_modules/${name}/package.json`,
			})),
			...Object.entries(OWN_PLUGINS).map(([name, fields]) => ({
				content: JSON.stringify({ name, ...fields }),
				path: `node_modules/${name}/package.json`,
			})),
			...(generated ? GENERATED : []),
		),
	];
}
