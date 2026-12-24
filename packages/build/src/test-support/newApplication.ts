// A new application's fixed files: those that compose the generated lists, the function that registers its foundation, and
// the kits its tests use, whose own registration, client module and admin screen no list may hold.
export const NEW_APPLICATION: Readonly<Record<string, string>> = {
	"src/client/admin/module.ts": `import { adminScreens } from "#generated/client/adminScreens.ts";

export const listed = adminScreens;
`,
	"src/client/modules.ts": `import { modules } from "#generated/client/modules.ts";

export const listed = modules;
`,
	"src/modules/notes/test-support/app.tsx": `import { adminScreen } from "@shivaedev/admin/client/adminApp.ts";
import { clientModule } from "@shivaedev/react/client/module.ts";

export const fakeModule = clientModule({}, () => ({}));
export const fakeScreen = adminScreen(FakePage, () => ({ component: Fake }));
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
const ADMIN_SCREEN = 'import { adminScreen } from "@shivaedev/admin/client/adminApp.ts";\n';
const CLIENT_MODULE = 'import { clientModule } from "@shivaedev/react/client/module.ts";\n';

// A registration, a client module and an admin screen in every form an author may write, two of them under one name, and objects that look like one.
export const FIRST_MODULES: Readonly<Record<string, string>> = {
	"src/client/admin/screens.tsx": `${ADMIN_SCREEN}export const usersScreen = adminScreen(UsersPage, () => ({ component: Users, detail: { component: Users } }));\nexport const jobsScreen = adminScreen(JobsPage, () => ({ component: Jobs }));\n`,
	"src/modules/archive/client/module.tsx": `${CLIENT_MODULE}export const archiveModule = clientModule({}, () => ({}));\n`,
	"src/modules/archive/server/registration.ts": `${APP_MODULE}export const registration = { module: Archive, services: Archive.layer } satisfies AppModule;\n`,
	"src/modules/drafts/server/registration.ts": `${APP_MODULE}const registered = { module: Drafts } satisfies AppModule;\nexport { registered as draftsRegistration };\n`,
	"src/modules/labels/client/admin/countScreen.tsx":
		'import * as Admin from "@shivaedev/admin/client/adminApp.ts";\nexport const countScreen = Admin.adminScreen(CountPage, () => ({ component: Count }));\n',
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
	"src/modules/tags/client/admin/tagsScreen.tsx": `${ADMIN_SCREEN}export const tagsScreen = adminScreen(TagsPage, () => ({ component: Tags }));\n`,
	"src/modules/tags/client/module.tsx": `${CLIENT_MODULE}export const tagsModule = clientModule({}, () => ({}));\n`,
	"src/modules/tags/server/registration.ts": `${APP_MODULE}export const tagsRegistration = { module: Tags } satisfies AppModule;\n`,
};
