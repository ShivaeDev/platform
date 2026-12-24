import { unusedCode } from "#rules/unusedCode.ts";
import { repositoryHas, ruleStory } from "#test/ruleStory.ts";
import { assertThat } from "#testing/assertThat.ts";

const MIGRATION = 'import { Effect } from "effect"; export default Effect.void;';

ruleStory.it(
	"code/unused treats every module in a migration folder as an entry, because the runner loads the folder, and the prerender module that the build finds by its path, and still reports any other module",
	[
		repositoryHas(
			{ content: '{"name":"app","type":"module","dependencies":{"effect":"*"}}', path: "package.json" },
			{ content: '{"include":["src"]}', path: "tsconfig.json" },
			{ content: "export const app = 1;", path: "src/server/app.test.ts" },
			{ content: MIGRATION, path: "src/server/migrations/0001_accounts.ts" },
			{ content: MIGRATION, path: "src/modules/billing/server/migrations/0002_invoices.ts" },
			{ content: MIGRATION, path: "src/modules/admin/billing/server/migrations/0002_invoices.ts" },
			{ content: MIGRATION, path: "src/server/migrations/helpers.ts" },
			{ content: "export const prerender = 1;", path: "src/client/prerender.ts" },
			{ content: MIGRATION, path: "src/server/abandoned.ts" },
		),
	],
	function* ({ check, locations }) {
		yield* check(unusedCode);

		yield* assertThat(yield* locations(), (actual) => actual.toEqual(["src/server/abandoned.ts"]));
	},
);
