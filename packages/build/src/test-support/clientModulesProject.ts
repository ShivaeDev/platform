// An application's client modules as it writes them, one per module folder, beside a server registration and a kit's own module, neither of which the client's list may import. Paths are relative to the project; the kit writes package.json and tsconfig.json.
export const CLIENT_MODULES_PROJECT: Readonly<Record<string, string>> = {
	"src/client/modules.ts": `import { modules } from "#generated/client/modules.ts";

export const listed = modules;
`,
	"src/modules/archive/client/module.tsx": `import { clientModule } from "@shivaedev/react/client/module.ts";

export const archiveModule = clientModule({}, () => ({}));
`,
	"src/modules/notes/client/module.tsx": `import { clientModule } from "@shivaedev/react/client/module.ts";

export const notesModule = clientModule({}, () => ({}));
`,
	"src/modules/notes/server/registration.ts": `import type { AppModule } from "@shivaedev/server/AppModule.ts";
import { Notes } from "#modules/notes/Notes.ts";

export const notesRegistration = { module: Notes, services: Notes.layer } satisfies AppModule;
`,
	"src/modules/notes/test-support/app.tsx": `import { clientModule } from "@shivaedev/react/client/module.ts";

export const fakeModule = clientModule({}, () => ({}));
`,
	"src/modules/tags/client/module.tsx": `import { clientModule } from "@shivaedev/react/client/module.ts";

export const tagsModule = clientModule({}, () => ({}));
`,
};
