import { adminPaths } from "#rules/imports/adminPaths.ts";
import { repositoryLinks, repositoryShows, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const POLLS = {
	"package.json": '{ "name": "polls", "type": "module", "imports": { "#*": "./src/*" }, "workspaces": ["packages/*"] }',
	"packages/ui/package.json": '{ "name": "@polls/ui", "exports": { "./*": "./src/*" } }',
	"packages/ui/src/Chart.tsx": "export const Chart = () => null;\n",
	"src/client/admin/module.ts": `import { adminApp } from "@shivaedev/admin/client/adminApp.ts";
import { AdminShell } from "#client/admin/Shell.tsx";
import { exportsModule } from "#modules/exports/client/module.tsx";
import { pollsModule } from "#modules/polls/client/module.tsx";

export const adminModule = adminApp({ modules: [exportsModule, pollsModule], shell: AdminShell });
`,
	"src/client/admin/Shell.tsx": "export const AdminShell = () => null;\n",
	"src/client/modules.ts": `import { adminModule } from "#client/admin/module.ts";
import { operatorsModule } from "#client/operators/module.ts";
import { pollsModule } from "#modules/polls/client/module.tsx";

export const clientModules = [pollsModule, adminModule, operatorsModule];
`,
	"src/client/Navigation.tsx": `import { useAdminNavigation } from "@shivaedev/admin/client/adminApp.ts";
import { historyScreen } from "#modules/exports/client/admin/historyScreen.tsx";

export const Navigation = [useAdminNavigation, historyScreen];
`,
	"src/client/operators/module.ts": `// reported: Only admin permissions or registrations reach this file. Move it to src/client/admin/operators/.
import { adminApp } from "@shivaedev/admin/client/adminApp.ts";

export const operatorsModule = adminApp({ modules: [] });
`,
	"src/modules/admin/people/client/Avatar.tsx": `// reported: Member code reaches this admin/ file. Move it to src/modules/people/client/.
export const Avatar = () => null;
`,
	"src/modules/exports/client/admin/historyScreen.tsx": `// reported: Member code reaches this admin/ file. Move it to src/modules/exports/client/.
export const historyScreen = {};
`,
	"src/modules/exports/client/admin/make.ts": "export const makeExports = () => ({});\n",
	"src/modules/exports/client/Download.tsx": "export const Download = () => null;\n",
	"src/modules/exports/client/module.tsx": `import { makeExports } from "#modules/exports/client/admin/make.ts";
import { Download } from "#modules/exports/client/Download.tsx";

export const exportsModule = { admin: [Download, makeExports] };
`,
	"src/modules/polls/admin/pages.ts": 'export const pages = ["/admin/results"];\n',
	"src/modules/polls/admin/permissions.ts": "export const ReadResults = {};\n",
	"src/modules/polls/admin/Results.ts": `import { defineModule } from "@shivaedev/contract/defineModule.ts";
import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";
import { ReadResults } from "#modules/polls/admin/permissions.ts";
import { summarize } from "#modules/polls/summarize.ts";

export const Results = defineModule({ middleware: permissionMiddleware(ReadResults), operations: [summarize] });
`,
	"src/modules/polls/client/admin/Legend.tsx": `// reported: Member code reaches this admin/ file. Move it to src/modules/polls/client/.
export const Legend = () => null;
`,
	"src/modules/polls/client/admin/resultsScreen.tsx": `import { Chart } from "@polls/ui/Chart.tsx";
import { Results } from "#modules/polls/admin/Results.ts";
import { Bars } from "#modules/polls/client/charts/Bars.tsx";
import { PollScreen } from "#modules/polls/client/PollScreen.tsx";

export const resultsScreen = [Results, Bars, Chart, PollScreen];
`,
	"src/modules/polls/client/charts/Bars.tsx": `// reported: Only admin permissions or registrations reach this file. Move it to src/modules/polls/client/admin/charts/.
export const Bars = () => null;
`,
	"src/modules/polls/client/module.tsx": `import { Legend } from "#modules/polls/client/admin/Legend.tsx";
import { resultsScreen } from "#modules/polls/client/admin/resultsScreen.tsx";
import { PollScreen } from "#modules/polls/client/PollScreen.tsx";
import { votersScreen } from "#modules/polls/client/votersScreen.tsx";

export const pollsModule = { admin: [resultsScreen, votersScreen, Legend], screens: [PollScreen] };
`,
	"src/modules/polls/client/PollScreen.tsx": `import { Avatar } from "#modules/admin/people/client/Avatar.tsx";

export const PollScreen = () => Avatar();
`,
	"src/modules/polls/client/votersScreen.tsx": `// reported: Only admin permissions or registrations reach this file. Move it to src/modules/polls/client/admin/.
import { adminScreen } from "@shivaedev/admin/client/adminApp.ts";

export const votersScreen = adminScreen({ path: "/admin/voters" });
`,
	"src/modules/polls/readResults.ts": `// reported: Only admin permissions or registrations reach this file. Move it to src/modules/polls/admin/.
import { permissionReadPolicy } from "@shivaedev/contract/permissionReadPolicy.ts";
import { ReadResults } from "#modules/polls/admin/permissions.ts";

export const readResults = permissionReadPolicy(ReadResults);
`,
	"src/modules/polls/roles.ts": "export const CastVote = {};\n",
	"src/modules/polls/server/admin/Recount.ts": `// reported: Member code reaches this admin/ file. Move it to src/modules/polls/server/.
export const Recount = {};
`,
	"src/modules/polls/server/admin/registration.ts": `import { countVotes } from "#modules/polls/server/queries/countVotes.ts";
import { votes } from "#modules/polls/server/votes.ts";

export const adminRegistration = [countVotes, votes];
`,
	"src/modules/polls/server/exportVotes.ts": `// reported: Only admin permissions or registrations reach this file. Move it to src/modules/polls/server/admin/.
import { requirePermission } from "@shivaedev/identity/server/requirePermission.ts";
import { ReadResults } from "#modules/polls/admin/permissions.ts";

export const exportVotes = () => requirePermission(ReadResults);
`,
	"src/modules/polls/server/queries/countVotes.ts": `// reported: Only admin permissions or registrations reach this file. Move it to src/modules/polls/server/admin/queries/.
export const countVotes = () => 0;
`,
	"src/modules/polls/server/registration.ts": `import { pages } from "#modules/polls/admin/pages.ts";
import { Results } from "#modules/polls/admin/Results.ts";
import { Recount } from "#modules/polls/server/admin/Recount.ts";
import { adminRegistration } from "#modules/polls/server/admin/registration.ts";
import { votes } from "#modules/polls/server/votes.ts";

export const polls = { admin: [Results, adminRegistration], operations: [Recount], pages, votes };
`,
	"src/modules/polls/server/results.spec.ts": `import { ReadResults } from "#modules/polls/admin/permissions.ts";

export const asked = ReadResults;
`,
	"src/modules/polls/server/votes.ts": "export const votes = {};\n",
	"src/modules/polls/summarize.ts": `// reported: Only admin permissions or registrations reach this file. Move it to src/modules/polls/admin/.
export const summarize = () => "";
`,
	"src/modules/polls/turnout.ts": `// reported: Only admin permissions or registrations reach this file. Move it to src/modules/polls/admin/.
import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";
import { ReadResults } from "#modules/polls/admin/permissions.ts";

export const turnout = { middleware: permissionMiddleware(ReadResults) };
`,
	"src/modules/polls/voting.ts": `import { permissionMiddleware } from "@shivaedev/identity/permissionMiddleware.ts";
import { CastVote } from "#modules/polls/roles.ts";

export const voting = { middleware: permissionMiddleware(CastVote) };
`,
	"src/server/legacyScreen.ts": `import { adminScreen } from "#server/html.ts";

export const legacyScreen = adminScreen("Polls moved to the new address");
`,
	"tests/admin/signIn.ts": "export const signIn = () => {};\n",
	"tests/start.ts": `import { signIn } from "./admin/signIn.ts";

signIn();
`,
};

ruleStory.it(
	"code that only administrators reach lives in an admin/ folder, and members never reach into one",
	[repositoryShows(POLLS), repositoryLinks("node_modules/@polls/ui", "../../packages/ui")],
	function* ({ check, marked }) {
		yield* check(adminPaths);

		yield* assertThat(yield* marked(), (actual) => actual.toEqual(POLLS));
	},
);
