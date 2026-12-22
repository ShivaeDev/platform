// A new application's fixed files: the two that compose the generated lists, the function that registers its foundation, and
// the kits its tests use, whose own registration and client module neither list may hold.
export const NEW_APPLICATION: Readonly<Record<string, string>> = {
	"src/client/modules.ts": `import { modules } from "#generated/client/modules.ts";

export const listed = modules;
`,
	"src/modules/notes/test-support/app.tsx": `import { clientModule } from "@shivaedev/react/client/module.ts";

export const fakeModule = clientModule({}, () => ({}));
`,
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
const CLIENT_MODULE = 'import { clientModule } from "@shivaedev/react/client/module.ts";\n';

// A registration and a client module in every form an author may write, two of them under one name, and objects that look like one.
export const FIRST_MODULES: Readonly<Record<string, string>> = {
	"src/modules/archive/client/module.tsx": `${CLIENT_MODULE}export const archiveModule = clientModule({}, () => ({}));\n`,
	"src/modules/archive/server/registration.ts": `${APP_MODULE}export const registration = { module: Archive, services: Archive.layer } satisfies AppModule;\n`,
	"src/modules/drafts/server/registration.ts": `${APP_MODULE}const registered = { module: Drafts } satisfies AppModule;\nexport { registered as draftsRegistration };\n`,
	"src/modules/labels/client/module.tsx":
		'import * as Client from "@shivaedev/react/client/module.ts";\nexport const labelsModule = Client.clientModule({}, () => ({}));\n',
	"src/modules/labels/server/registration.ts":
		'import type * as Server from "@shivaedev/server/AppModule.ts";\nexport const registration = { module: Labels } satisfies Server.AppModule;\n',
	"src/screens/notes.ts": "export const notesScreen = { module: Notes };\n",
	"src/server/admin.ts": "export const admin = { module: Admin } satisfies AdminRegistration;\n",
	"src/server/local.ts": "const local = { module: Local, services: Local.layer };\n",
	"src/server/usage.ts":
		'import type { AppModule as Registration } from "@shivaedev/server/AppModule.ts";\nexport const usage = { admin: Usage.admin } satisfies Registration;\n',
};

export const ADMIN_REGISTERS: Readonly<Record<string, string>> = {
	"src/server/admin.ts": `${APP_MODULE}export const admin = { module: Admin } satisfies AppModule;\n`,
};

export const TAGS_JOINS: Readonly<Record<string, string>> = {
	"src/modules/tags/client/module.tsx": `${CLIENT_MODULE}export const tagsModule = clientModule({}, () => ({}));\n`,
	"src/modules/tags/server/registration.ts": `${APP_MODULE}export const tagsRegistration = { module: Tags } satisfies AppModule;\n`,
};
