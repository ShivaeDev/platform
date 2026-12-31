import { Path, Record as Records } from "effect";
import { accountsModule } from "#test/accountsModule.ts";
import { catalogProject } from "#test/catalogProject.ts";
import { CREDENTIAL_MODEL } from "#test/credentialModel.ts";
import { projectIn, TSCONFIG, writeFiles } from "#test/fixtureProject.ts";
import { LOANS_PROJECT } from "#test/loansProject.ts";
import { MISPLACED_MODULES } from "#test/misplacedModules.ts";
import { NEW_APPLICATION } from "#test/newApplication.ts";
import { NOTES_PROJECT } from "#test/notesProject.ts";
import { project } from "#test/project.ts";
import { PUBLIC_SHAPE_PROJECT } from "#test/publicShapeProject.ts";
import { readingsProject } from "#test/readingsProject.ts";
import { refusedModule } from "#test/refusedModule.ts";
import { shelvesProject } from "#test/shelvesProject.ts";

export const everyWireShape = project.trait(
	"project",
	"the application returns every shape the wire carries: notes, a catalog of branded ids and JSON, readings with a sensitive pulse, a stored credential's public fields and counts from repositories built as they read",
	({ root }) =>
		writeFiles(root, {
			...NOTES_PROJECT,
			...catalogProject,
			...PUBLIC_SHAPE_PROJECT,
			...readingsProject,
			...shelvesProject,
			"src/modules/credentials/model.ts": CREDENTIAL_MODEL,
			"tsconfig.json": JSON.stringify({ ...TSCONFIG, compilerOptions: { ...TSCONFIG.compilerOptions, lib: ["DOM", "ESNext"] } }),
		}),
);

export const sharedSettings = project.trait(
	"page",
	"the notes module returns a type of an installed package, a declaration file describes two of its imports, and the tsconfig extends a package's config and tsconfig.shared.json",
	({ root }) =>
		writeFiles(root, {
			"node_modules/@acme/priority/index.d.ts": 'export type Priority = "high" | "low";\n',
			"node_modules/@acme/priority/package.json": '{ "name": "@acme/priority", "types": "./index.d.ts" }\n',
			"node_modules/@acme/tsconfig/package.json": '{ "name": "@acme/tsconfig" }\n',
			"node_modules/@acme/tsconfig/tsconfig.json": '{ "compilerOptions": { "strictNullChecks": true } }\n',
			"pnpm-lock.yaml": "'@acme/priority@1.0.0': {}\n",
			"src/modules/notes/pin.ts": `import { Schema } from "effect";
import type { Priority } from "@acme/priority";
import { ring } from "@acme/bell";
import paper from "#modules/notes/paper.svg";
import { command } from "@shivaedev/contract/operation.ts";
import { NotesStore } from "#modules/notes/store.ts";

interface PinnedNote {
	readonly priority: Priority;
}

export const Pin = command("pin", {
	payload: { id: Schema.Number },
	*run({ id }) {
		yield* (yield* NotesStore).find(id);
		ring(paper);
		const priority: Priority = "high";
		const note: PinnedNote = { priority };
		return note;
	},
});
`,
			"src/types/untyped.d.ts": 'declare module "@acme/bell";\n\ndeclare module "*.svg" {\n\tconst address: string;\n\texport default address;\n}\n',
			"tsconfig.json": `${JSON.stringify({
				...TSCONFIG,
				extends: [TSCONFIG.extends, "@acme/tsconfig", "./tsconfig.shared.json"],
			})}\n`,
			"tsconfig.shared.json": '{ "compilerOptions": {} }\n',
		}),
);

export const newApplication = project.trait(
	"project",
	"a new application, in a folder named modules, imports the three generated lists and has no module yet, only the kits its tests use",
	function* (engine) {
		const path = yield* Path.Path;
		engine.root = yield* projectIn(path.join(engine.root, "modules", "my-app"));
		yield* writeFiles(engine.root, NEW_APPLICATION);
	},
);

export const loansApplication = project.trait(
	"project",
	"an application whose accounts have roles has a page of loans in its admin area, and the module behind it",
	({ root }) => writeFiles(root, LOANS_PROJECT),
);

// For each operation what its author wrote, and what generate says about it.
type Mistakes = Readonly<Record<string, readonly [code: string, message: string]>>;

function codeOf(mistakes: Mistakes) {
	return Records.map(mistakes, ([code]) => code);
}

export function refusedOperations(operations: Mistakes) {
	return project.trait("project", "the application has operations the wire cannot carry exactly and misplaced modules", ({ root }) =>
		writeFiles(root, { ...MISPLACED_MODULES, ...refusedModule(codeOf(operations)) }),
	);
}

export function storedCredentialsReturned(returned: Mistakes) {
	return project.trait("project", "the application's operations return a stored credential or its server-only digest", ({ root }) =>
		writeFiles(root, accountsModule(codeOf(returned))),
	);
}
