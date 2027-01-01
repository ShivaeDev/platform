import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { deployedApp } from "#test/deployed/app.ts";

const COMMANDS = `This app has:
  start           Run the web server
  migrate         Apply the migrations
  setup           Create the local databases, with --fresh an empty one
  auth-migration  Print a migration for what the sign-in needs and the database lacks
`;

deployedApp.it(
	"a command that the app does not have ends with an error and the list of those it has, without the worker, the seed and the administrator that this app lacks",
	[],
	function* ({ runs }) {
		yield* outcomes([
			["no command", () => runs(), { exitCode: 1, log: `ERROR (#1): UnknownCommand: Name a command. ${COMMANDS}` }],
			["a wrong one", () => runs("serve"), { exitCode: 1, log: `ERROR (#1): UnknownCommand: There is no command serve. ${COMMANDS}` }],
			[
				"one that main.ts could name",
				() => runs("seed"),
				{ exitCode: 1, log: `ERROR (#1): UnknownCommand: There is no command seed. It appears once main.ts names seed. ${COMMANDS}` },
			],
		]);
	},
);
