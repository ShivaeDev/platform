import { namedAfterExport } from "#rules/files/namedAfterExport.ts";
import { adminPaths } from "#rules/imports/adminPaths.ts";
import { importsAliased } from "#rules/imports/aliased.ts";
import { importStory, repositoryHas } from "#test/importStory.ts";
import { assertThat } from "#testing/assertThat.ts";

importStory.it(
	"a client module lists its own admin screens, and the app's modules and navigation reach the admin area that composes them with the admin shell, under every naming and import rule",
	[
		repositoryHas(
			{ content: '{"name":"app","type":"module","imports":{"#*":"./src/*"}}', path: "package.json" },
			{
				content:
					'import { adminArea } from "#client/adminArea.ts";\nimport { pollsModule } from "#modules/polls/client/module.tsx";\nexport const clientModules = [pollsModule, adminArea.module];',
				path: "src/client/modules.ts",
			},
			{
				content: 'import { adminArea } from "#client/adminArea.ts";\nexport const useLinks = adminArea.useNavigation;',
				path: "src/client/useLinks.ts",
			},
			{
				content:
					'import { adminApp } from "@shivaedev/admin/client/adminApp.ts";\nimport { AdminShell } from "#client/admin/Shell.tsx";\nimport { pollsModule } from "#modules/polls/client/module.tsx";\nexport const adminArea = adminApp({ modules: [pollsModule], shell: AdminShell });',
				path: "src/client/adminArea.ts",
			},
			{ content: "export const AdminShell = () => null;", path: "src/client/admin/Shell.tsx" },
			{
				content:
					'import { clientModule } from "@shivaedev/react/client/module.ts";\nimport { resultsScreen } from "#modules/polls/client/admin/resultsScreen.tsx";\nexport const pollsModule = clientModule({}, () => ({}), { admin: [resultsScreen] });',
				path: "src/modules/polls/client/module.tsx",
			},
			{
				content:
					'import { adminScreen } from "@shivaedev/admin/client/adminApp.ts";\nimport { ResultsPage } from "#modules/polls/admin/ResultsPage.ts";\nexport const resultsScreen = adminScreen(ResultsPage);',
				path: "src/modules/polls/client/admin/resultsScreen.tsx",
			},
			{
				content: 'import { adminPage } from "@shivaedev/admin/page.ts";\nexport const ResultsPage = adminPage();',
				path: "src/modules/polls/admin/ResultsPage.ts",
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
