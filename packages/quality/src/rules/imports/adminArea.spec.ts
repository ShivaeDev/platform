import { namedAfterExport } from "#rules/files/namedAfterExport.ts";
import { adminPaths } from "#rules/imports/adminPaths.ts";
import { importsAliased } from "#rules/imports/aliased.ts";
import { importStory, repositoryHas } from "#test/importStory.ts";
import { assertThat } from "#testing/assertThat.ts";

importStory.it(
	"a client module lists its own admin screens, the app's modules compose the admin area's module that builds them with the admin shell, and member navigation reads the pages through the hook, under every naming and import rule",
	[
		repositoryHas(
			{ content: '{"name":"app","type":"module","imports":{"#*":"./src/*"}}', path: "package.json" },
			{
				content:
					'import { adminModule } from "#client/admin/module.ts";\nimport { pollsModule } from "#modules/polls/client/module.tsx";\nexport const clientModules = [pollsModule, adminModule];',
				path: "src/client/modules.ts",
			},
			{
				content: 'import { useAdminNavigation } from "@shivaedev/admin/client/adminApp.ts";\nexport const useLinks = useAdminNavigation;',
				path: "src/client/useLinks.ts",
			},
			{
				content:
					'import { adminApp } from "@shivaedev/admin/client/adminApp.ts";\nimport { AdminShell } from "#client/admin/Shell.tsx";\nimport { pollsModule } from "#modules/polls/client/module.tsx";\nexport const adminModule = adminApp({ modules: [pollsModule], shell: AdminShell });',
				path: "src/client/admin/module.ts",
			},
			{ content: "export const AdminShell = () => null;", path: "src/client/admin/Shell.tsx" },
			{
				content:
					'import { clientModule } from "@shivaedev/react/client/module.ts";\nimport { resultsScreen } from "#modules/polls/client/admin/resultsScreen.tsx";\nexport const pollsModule = clientModule({}, () => ({}), { admin: [resultsScreen] });',
				path: "src/modules/polls/client/module.tsx",
			},
			{
				content:
					'import { adminScreen } from "@shivaedev/admin/client/adminApp.ts";\nimport { Results } from "#modules/polls/admin/Results.ts";\nexport const resultsScreen = adminScreen({ contract: Results });',
				path: "src/modules/polls/client/admin/resultsScreen.tsx",
			},
			{
				content: 'import { defineModule } from "@shivaedev/contract/defineModule.ts";\nexport const Results = defineModule();',
				path: "src/modules/polls/admin/Results.ts",
			},
		),
	],
	function* ({ check, files }) {
		yield* check(adminPaths);
		const admin = yield* files();
		yield* check(importsAliased);
		const aliased = yield* files();
		yield* check(namedAfterExport);
		const named = yield* files();

		yield* assertThat({ admin, aliased, named }, (actual) => actual.toEqual({ admin: [], aliased: [], named: [] }));
	},
);

importStory.it(
	"member navigation that imports the admin area's module reaches it and the admin shell it composes",
	[
		repositoryHas(
			{ content: 'import { adminModule } from "./admin/module.ts";\nexport const area = adminModule;', path: "src/client/Navigation.tsx" },
			{
				content:
					'import { adminApp } from "@shivaedev/admin/client/adminApp.ts";\nimport { AdminShell } from "./Shell.tsx";\nexport const adminModule = adminApp({ modules: [], shell: AdminShell });',
				path: "src/client/admin/module.ts",
			},
			{ content: "export const AdminShell = () => null;", path: "src/client/admin/Shell.tsx" },
		),
	],
	function* ({ check, files }) {
		yield* check(adminPaths);

		yield* assertThat(yield* files(), (actual) => actual.toEqual(["src/client/admin/Shell.tsx", "src/client/admin/module.ts"]));
	},
);

importStory.it(
	"an admin area built outside admin/ reaches the admin shell from the app's modules",
	[
		repositoryHas(
			{ content: 'import { adminArea } from "./adminArea.ts";\nexport const clientModules = [adminArea];', path: "src/client/modules.ts" },
			{
				content:
					'import { adminApp } from "@shivaedev/admin/client/adminApp.ts";\nimport { AdminShell } from "./admin/Shell.tsx";\nexport const adminArea = adminApp({ modules: [], shell: AdminShell });',
				path: "src/client/adminArea.ts",
			},
			{ content: "export const AdminShell = () => null;", path: "src/client/admin/Shell.tsx" },
		),
	],
	function* ({ check, messages }) {
		yield* check(adminPaths);

		yield* assertThat(yield* messages(), (actual) => actual.toEqual(["Member code reaches this admin/ file. Move it to src/client/."]));
	},
);

importStory.it(
	"member code that imports the admin shell without building the admin area reaches an admin file",
	[
		repositoryHas(
			{ content: 'import { AdminShell } from "./admin/Shell.tsx";\nexport const shell = AdminShell;', path: "src/client/Navigation.tsx" },
			{ content: "export const AdminShell = () => null;", path: "src/client/admin/Shell.tsx" },
		),
	],
	function* ({ check, messages }) {
		yield* check(adminPaths);

		yield* assertThat(yield* messages(), (actual) => actual.toEqual(["Member code reaches this admin/ file. Move it to src/client/."]));
	},
);
