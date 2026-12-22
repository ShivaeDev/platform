// An application's client modules as it writes them, one per module folder, beside a server registration and a kit's own module, neither of which the client's list may import. Paths are relative to the project; the kit writes package.json and tsconfig.json.
import { registrationOf } from "#test/registrationsProject.ts";

function clientModuleOf(name: string) {
	return `import { clientModule } from "@shivaedev/react/client/module.ts";

export const ${name} = clientModule({}, () => ({}));
`;
}

export const CLIENT_MODULES_PROJECT: Readonly<Record<string, string>> = {
	"src/client/modules.ts": `import { modules } from "#generated/client/modules.ts";

export const listed = modules;
`,
	"src/modules/archive/client/module.tsx": clientModuleOf("archiveModule"),
	"src/modules/notes/client/module.tsx": clientModuleOf("notesModule"),
	"src/modules/notes/server/registration.ts": registrationOf("notesRegistration", "Notes"),
	"src/modules/notes/test-support/app.tsx": clientModuleOf("fakeModule"),
	"src/modules/tags/client/module.tsx": clientModuleOf("tagsModule"),
};
