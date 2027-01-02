// A new application's fixed files: the one that composes the generated list, the function that registers its foundation, and
// the kits its tests use, whose own registration the list may not hold.
export const NEW_APPLICATION: Readonly<Record<string, string>> = {
	"src/modules/notes/test-support/host.ts": `import type { AppModule } from "@shivaedev/server/AppModule.ts";

export const hostRegistration = { module: Notes, services: Notes.layer } satisfies AppModule;
`,
	"src/server/modules.ts": `import { modules } from "#generated/server/modules.ts";

export const served = modules;
`,
	"src/server/registration.test.ts": `import type { AppModule } from "@shivaedev/server/AppModule.ts";

export const tested = { module: Notes, services: Notes.layer } satisfies AppModule;
`,
	"src/server/registration.ts": `import type { AppModule } from "@shivaedev/server/AppModule.ts";

export function serverRegistration(modules: readonly AppModule[]) {
	return { group: Foundation, handlers: Foundation.handlers, name: "foundation", services: Foundation.layer(modules) } satisfies AppModule;
}
`,
};

const APP_MODULE = 'import type { AppModule } from "@shivaedev/server/AppModule.ts";\n';

// A registration in every form an author may write, two of them under one name, and objects that look like one.
export const FIRST_MODULES: Readonly<Record<string, string>> = {
	"src/modules/archive/server/registration.ts": `${APP_MODULE}export const registration = { module: Archive, services: Archive.layer } satisfies AppModule;\n`,
	"src/modules/drafts/server/registration.ts": `${APP_MODULE}const registered = { module: Drafts } satisfies AppModule;\nexport { registered as draftsRegistration };\n`,
	"src/modules/labels/server/registration.ts":
		'import type * as Server from "@shivaedev/server/AppModule.ts";\nexport const registration = { module: Labels } satisfies Server.AppModule;\n',
	"src/screens/notes.ts": "export const notesScreen = { module: Notes };\n",
	"src/server/admin.ts": "export const admin = { module: Admin } satisfies AdminRegistration;\n",
	"src/server/local.ts": "const local = { module: Local, services: Local.layer };\n",
	"src/server/usage.ts":
		'import type { AppModule as Registration } from "@shivaedev/server/AppModule.ts";\nexport const usage = { jobs: [Usage] } satisfies Registration;\n',
};

export const ADMIN_REGISTERS: Readonly<Record<string, string>> = {
	"src/server/admin.ts": `${APP_MODULE}export const admin = { module: Admin } satisfies AppModule;\n`,
};

export const TAGS_JOINS: Readonly<Record<string, string>> = {
	"src/modules/tags/server/registration.ts": `${APP_MODULE}export const tagsRegistration = { module: Tags } satisfies AppModule;\n`,
};
