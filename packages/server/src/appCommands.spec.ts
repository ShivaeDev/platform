import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { deployedApp } from "#test/deployed/deployedApp.ts";

const COMMANDS = `This app has:
  start           Run the web server
  migrate         Apply the migrations
  setup           Create the local databases, with --fresh an empty one
`;

deployedApp.it(
	"a command that the app does not have ends with an error and the list of those it has, without the worker, the seed and the administrator that this app lacks",
	[],
	function* ({ runs }) {
		yield* outcomes([
			["no command", () => runs(), { exitCode: 1, log: `ERROR (#1): UnknownCommand: Name a command. ${COMMANDS}` }],
			["a wrong one", () => runs("serve"), { exitCode: 1, log: `ERROR (#1): UnknownCommand: There is no command serve. ${COMMANDS}` }],
			["one for the jobs", () => runs("worker"), { exitCode: 1, log: `ERROR (#1): UnknownCommand: There is no command worker. ${COMMANDS}` }],
		]);
	},
);
