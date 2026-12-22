import { Effect, FileSystem, Path } from "effect";
import { CATALOG_PROJECT } from "#test/catalogProject.ts";
import { CREDENTIAL_MODEL } from "#test/credentialModel.ts";
import { TALLIES_PROJECT } from "#test/draftsProject.ts";
import { projectIn, TSCONFIG, writeFiles } from "#test/fixtureProject.ts";
import { MISPLACED_MODULES } from "#test/misplacedModules.ts";
import { NEW_APPLICATION } from "#test/newApplication.ts";
import { NOTES_PROJECT } from "#test/notesProject.ts";
import { project } from "#test/project.ts";
import { PUBLIC_SHAPE_PROJECT } from "#test/publicShapeProject.ts";
import { READINGS_PROJECT } from "#test/readingsProject.ts";
import { refusedFiles } from "#test/refusedFiles.ts";
import { SERVER_ONLY_PROJECT } from "#test/serverOnlyProject.ts";
import { SHELVES_PROJECT } from "#test/shelvesProject.ts";

export function everyWireShape() {
	return project.trait(
		"project",
		"the application returns every shape the wire carries: notes, a catalog of branded ids and JSON, readings with a sensitive pulse, a stored credential's public fields and counts from repositories built as they read",
		({ root }) =>
			writeFiles(root, {
				...NOTES_PROJECT,
				...CATALOG_PROJECT,
				...PUBLIC_SHAPE_PROJECT,
				...READINGS_PROJECT,
				...SHELVES_PROJECT,
				"src/modules/credentials/model.ts": CREDENTIAL_MODEL,
				"tsconfig.json": JSON.stringify({ ...TSCONFIG, compilerOptions: { ...TSCONFIG.compilerOptions, lib: ["DOM", "ESNext"] } }),
			}),
	);
}

export function sharedSettings() {
	return project.trait(
		"page",
		"the notes module returns a type of an installed package, and the tsconfig extends a package's config and tsconfig.shared.json",
		({ root }) =>
			writeFiles(root, {
				"node_modules/@acme/priority/index.d.ts": 'export type Priority = "high" | "low";\n',
				"node_modules/@acme/priority/package.json": '{ "name": "@acme/priority", "types": "./index.d.ts" }\n',
				"node_modules/@acme/tsconfig/package.json": '{ "name": "@acme/tsconfig" }\n',
				"node_modules/@acme/tsconfig/tsconfig.json": '{ "compilerOptions": { "strictNullChecks": true } }\n',
				"pnpm-lock.yaml": "'@acme/priority@1.0.0': {}\n",
				"src/modules/notes/pin.ts": `import { Schema } from "effect";
import type { Priority } from "@acme/priority";
import { command } from "@shivaedev/contract/operation.ts";
import { NotesStore } from "#modules/notes/store.ts";

interface PinnedNote {
	readonly priority: Priority;
}

export const Pin = command("pin", {
	payload: { id: Schema.Number },
	*run({ id }) {
		yield* (yield* NotesStore).find(id);
		const priority: Priority = "high";
		const note: PinnedNote = { priority };
		return note;
	},
});
`,
				"tsconfig.json": `${JSON.stringify({
					...TSCONFIG,
					extends: [TSCONFIG.extends, "@acme/tsconfig", "./tsconfig.shared.json"],
				})}\n`,
				"tsconfig.shared.json": '{ "compilerOptions": {} }\n',
			}),
	);
}

export function talliesBeforeTheirLevel() {
	return project.trait(
		"project",
		"the author wrote the tallies module first, and its operation imports a type from #modules/tallies/level.ts, which does not exist yet",
		({ root }) => writeFiles(root, TALLIES_PROJECT),
	);
}

export function newApplication() {
	return project.trait(
		"project",
		"a new application, in a folder named modules, imports both module lists and has no module yet, only the kits its tests use",
		function* (engine) {
			const path = yield* Path.Path;
			engine.root = yield* projectIn(path.join(engine.root, "modules", "my-app"));
			yield* writeFiles(engine.root, NEW_APPLICATION);
		},
	);
}

export function refusedModules() {
	return project.trait("project", "the application has operations the wire cannot carry exactly and misplaced modules", ({ root }) =>
		writeFiles(root, { ...MISPLACED_MODULES, ...refusedFiles }),
	);
}

export function storedCredentialsReturned() {
	return project.trait("project", "the application's operations return a stored credential or its server-only digest", ({ root }) =>
		writeFiles(root, { ...SERVER_ONLY_PROJECT, "src/modules/accounts/model.ts": CREDENTIAL_MODEL }),
	);
}

// The link to this repository's own @shivaedev/server is removed, never followed, so the package itself is left alone.
export function serverWithoutAppModule() {
	return project.trait("page", "the application's installed @shivaedev/server declares no AppModule", ({ root }) =>
		Effect.gen(function* () {
			const fs = yield* FileSystem.FileSystem;
			const path = yield* Path.Path;
			yield* fs.remove(path.join(root, "node_modules", "@shivaedev", "server"));
			yield* writeFiles(root, {
				"node_modules/@shivaedev/server/package.json": `${JSON.stringify({ exports: { "./*.ts": "./src/*.ts" }, name: "@shivaedev/server", type: "module" })}\n`,
				"node_modules/@shivaedev/server/src/AppModule.ts": "export type ModuleLayer = Layer.Any;\n",
			});
		}),
	);
}
