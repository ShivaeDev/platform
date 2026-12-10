import { namedAfterExport } from "#rules/files/namedAfterExport.ts";
import { adminPaths } from "#rules/imports/adminPaths.ts";
import { importsAliased } from "#rules/imports/aliased.ts";
import { importStory, repositoryHas } from "#test/importStory.ts";
import { assertThat } from "#testing/assertThat.ts";

for (const directory of ["", "packages/app/"]) {
	importStory.it(
		`admin registration dependencies outside admin/ name their destination in ${directory || "the root"}`,
		[
			repositoryHas(
				{ content: 'import "./adminRegistration.ts";', path: `${directory}src/modules/notes/server/registration.ts` },
				{
					content:
						'import { serveAdminPage as register } from "@shivaedev/admin/server/serveAdminPage.ts";\nimport "./queries/read.ts";\nexport const statistics = register();',
					path: `${directory}src/modules/notes/server/adminRegistration.ts`,
				},
				{ content: "export const read = 1;", path: `${directory}src/modules/notes/server/queries/read.ts` },
			),
		],
		function* ({ check, findings }) {
			yield* check(adminPaths);

			yield* assertThat(yield* findings(), (actual) =>
				actual.toEqual([
					{
						file: `${directory}src/modules/notes/server/adminRegistration.ts`,
						message: `Only admin permissions or registrations reach this file. Move it to ${directory}src/modules/notes/server/admin/.`,
					},
					{
						file: `${directory}src/modules/notes/server/queries/read.ts`,
						message: `Only admin permissions or registrations reach this file. Move it to ${directory}src/modules/notes/server/admin/queries/.`,
					},
				]),
			);
		},
	);
}

importStory.it(
	"an admin permission identifies a misplaced guarded handler",
	[
		repositoryHas(
			{
				content:
					'import { requirePermission as demand } from "@shivaedev/identity/server/requirePermission.ts";\nimport { ReadStatistics } from "../../admin/permissions.ts";\nexport const handler = () => demand(ReadStatistics);',
				path: "src/modules/notes/server/handler.ts",
			},
			{ content: "export const ReadStatistics = {};", path: "src/modules/admin/permissions.ts" },
		),
	],
	function* ({ check, messages }) {
		yield* check(adminPaths);

		yield* assertThat(yield* messages(), (actual) =>
			actual.toEqual(["Only admin permissions or registrations reach this file. Move it to src/modules/notes/server/admin/."]),
		);
	},
);

importStory.it(
	"member reach through a helper reports admin implementations with a member destination",
	[
		repositoryHas(
			{ content: 'import "./helper.ts";', path: "src/modules/notes/client/Screen.ts" },
			{ content: 'export { view } from "./admin/View.ts";', path: "src/modules/notes/client/helper.ts" },
			{ content: "export const view = 1;", path: "src/modules/notes/client/admin/View.ts" },
		),
	],
	function* ({ check, findings }) {
		yield* check(adminPaths);

		yield* assertThat(yield* findings(), (actual) =>
			actual.toEqual([
				{ file: "src/modules/notes/client/admin/View.ts", message: "Member code reaches this admin/ file. Move it to src/modules/notes/client/." },
			]),
		);
	},
);

importStory.it(
	"a member module composes its admin subfolder and shares member persistence",
	[
		repositoryHas(
			{ content: 'import "./admin/registration.ts";\nimport "./member.ts";', path: "src/modules/notes/server/registration.ts" },
			{ content: 'import "./repository.ts";', path: "src/modules/notes/server/member.ts" },
			{ content: "export const repository = {};", path: "src/modules/notes/server/repository.ts" },
			{ content: 'import "./read.ts";\nexport const adminRegistration = {};', path: "src/modules/notes/server/admin/registration.ts" },
			{ content: 'import "../repository.ts";', path: "src/modules/notes/server/admin/read.ts" },
			{
				content: 'import { adminPage } from "@shivaedev/admin/page.ts";\nexport const page = adminPage();',
				path: "src/modules/notes/admin/pages.ts",
			},
			{ content: 'import "../member.ts";', path: "src/modules/notes/server/admin/read.spec.ts" },
		),
	],
	function* ({ check, findings }) {
		yield* check(adminPaths);

		yield* assertThat(yield* findings(), (actual) => actual.toEqual([]));
	},
);

importStory.it(
	"a client module lists its own admin screens and the app's modules add the admin area, through the package alias under every naming and import rule",
	[
		repositoryHas(
			{ content: '{"name":"app","type":"module","imports":{"#*":"./src/*"}}', path: "package.json" },
			{
				content:
					'import { adminArea } from "#client/admin/area.ts";\nimport { pollsModule } from "#modules/polls/client/module.tsx";\nexport const clientModules = [pollsModule, adminArea.module];',
				path: "src/client/modules.ts",
			},
			{
				content:
					'import { adminApp } from "@shivaedev/admin/client/adminApp.ts";\nimport { pollsModule } from "#modules/polls/client/module.tsx";\nexport const adminArea = adminApp({ modules: [pollsModule] });',
				path: "src/client/admin/area.ts",
			},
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
	"a member client module cannot import an admin view directly",
	[
		repositoryHas(
			{ content: 'import "./admin/View.ts";', path: "src/modules/notes/client/module.tsx" },
			{ content: "export const view = 1;", path: "src/modules/notes/client/admin/View.ts" },
		),
	],
	function* ({ check, messages }) {
		yield* check(adminPaths);

		yield* assertThat(yield* messages(), (actual) => actual.toEqual(["Member code reaches this admin/ file. Move it to src/modules/notes/client/."]));
	},
);

importStory.it(
	"whole admin modules and literal dynamic imports retain reachability across cycles",
	[
		repositoryHas(
			{ content: 'export const load = () => import("../../../users/client/View.ts");', path: "src/modules/admin/users/client/registration.ts" },
			{ content: 'import "./helper.ts";\nexport const view = 1;', path: "src/modules/users/client/View.ts" },
			{ content: 'import "./View.ts";', path: "src/modules/users/client/helper.ts" },
		),
	],
	function* ({ check, files }) {
		yield* check(adminPaths);

		yield* assertThat(yield* files(), (actual) => actual.toEqual(["src/modules/users/client/View.ts", "src/modules/users/client/helper.ts"]));
	},
);

importStory.it(
	"a member type import also names the shared destination for an admin file",
	[
		repositoryHas(
			{ content: 'import type { Page } from "./admin/page.ts";\nexport const member = 1;', path: "src/member.ts" },
			{ content: "export interface Page { readonly id: string }", path: "src/admin/page.ts" },
		),
	],
	function* ({ check, findings }) {
		yield* check(adminPaths);

		yield* assertThat(yield* findings(), (actual) =>
			actual.toEqual([{ file: "src/admin/page.ts", message: "Member code reaches this admin/ file. Move it to src/." }]),
		);
	},
);

importStory.it(
	"test consumers do not turn admin implementations into member code",
	[
		repositoryHas(
			{ content: "export const page = {};", path: "src/admin/page.ts" },
			{ content: 'import "./admin/page.ts";', path: "src/page.spec.ts" },
		),
	],
	function* ({ check, findings }) {
		yield* check(adminPaths);

		yield* assertThat(yield* findings(), (actual) => actual.toEqual([]));
	},
);

importStory.it(
	"member registration composition cannot import an admin view directly",
	[
		repositoryHas(
			{ content: 'import "./admin/View.ts";', path: "src/modules/notes/client/registration.ts" },
			{ content: "export const view = 1;", path: "src/modules/notes/client/admin/View.ts" },
		),
	],
	function* ({ check, messages }) {
		yield* check(adminPaths);

		yield* assertThat(yield* messages(), (actual) => actual.toEqual(["Member code reaches this admin/ file. Move it to src/modules/notes/client/."]));
	},
);

importStory.it(
	"a misplaced admin page and its aliased dependency belong in admin folders",
	[
		repositoryHas(
			{ content: '{"compilerOptions":{"paths":{"#*": ["./src/*"]}}}', path: "tsconfig.json" },
			{
				content:
					'import { adminPage as page } from "@shivaedev/admin/page.ts";\nimport "#modules/notes/schema.ts";\nexport const statistics = page();',
				path: "src/modules/notes/pages.ts",
			},
			{ content: "export const schema = {};", path: "src/modules/notes/schema.ts" },
		),
	],
	function* ({ check, messages }) {
		yield* check(adminPaths);

		yield* assertThat(yield* messages(), (actual) =>
			actual.toEqual([
				"Only admin permissions or registrations reach this file. Move it to src/modules/notes/admin/.",
				"Only admin permissions or registrations reach this file. Move it to src/modules/notes/admin/.",
			]),
		);
	},
);

importStory.it(
	"curried permission middleware identifies an admin-only module outside admin paths",
	[
		repositoryHas(
			{
				content:
					'import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";\nimport { ReadStatistics } from "../../admin/permissions.ts";\nexport class StatisticsPermission extends permissionMiddleware<StatisticsPermission>()("Statistics", ReadStatistics) {}',
				path: "src/modules/notes/StatisticsPermission.ts",
			},
			{ content: "export const ReadStatistics = {};", path: "src/admin/permissions.ts" },
		),
	],
	function* ({ check, messages }) {
		yield* check(adminPaths);

		yield* assertThat(yield* messages(), (actual) =>
			actual.toEqual(["Only admin permissions or registrations reach this file. Move it to src/modules/notes/admin/."]),
		);
	},
);

importStory.it(
	"a member consumer of a whole admin module names the matching member module folder",
	[
		repositoryHas(
			{ content: 'import "../../admin/users/client/View.ts";', path: "src/modules/notes/client/Screen.ts" },
			{ content: "export const view = 1;", path: "src/modules/admin/users/client/View.ts" },
		),
	],
	function* ({ check, messages }) {
		yield* check(adminPaths);

		yield* assertThat(yield* messages(), (actual) => actual.toEqual(["Member code reaches this admin/ file. Move it to src/modules/users/client/."]));
	},
);
