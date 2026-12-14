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

// The app's own packages, beside it in the repository.
const OWN_PACKAGES = {
	"@notes/icons": {},
	"@notes/share-sheet": { ...PLUGIN, exports: { ".": "./src/index.ts" } },
	"@notes/widget": PLUGIN,
};

const { "@shivaedev/native": _, ...listed } = { ...PACKAGES, ...OWN_PACKAGES };

const GENERATED: readonly SeedFile[] = [
	{ content: '{"webDir":"dist"}', path: "capacitor.config.json" },
	{ content: "", path: "android/capacitor.settings.gradle" },
];

const MAIN = `import { defineNativeApp } from "@shivaedev/native/defineNativeApp.ts";
import type { Haptics } from "@shivaedev/native/client/parts/haptics.ts";

const haptics: Haptics = "none";
defineNativeApp(haptics);
`;

// An app that gets the phone package through the platform and imports its declaration and no part, only the type of one.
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
			{ content: MAIN, path: "src/main.ts" },
			{ content: "export function defineNativeApp() {}", path: "node_modules/@shivaedev/native/defineNativeApp.js" },
			{ content: "export type Haptics = string;", path: "node_modules/@shivaedev/native/client/parts/haptics.d.ts" },
			...Object.entries(PACKAGES).map(([name, fields]) => ({
				content: JSON.stringify({ main: "index.js", name, ...fields }),
				path: `node_modules/${name}/package.json`,
			})),
			...Object.entries(OWN_PACKAGES).map(([name, fields]) => ({
				content: JSON.stringify({ name, ...fields }),
				path: `node_modules/${name}/package.json`,
			})),
			...(generated ? GENERATED : []),
		),
	];
}
