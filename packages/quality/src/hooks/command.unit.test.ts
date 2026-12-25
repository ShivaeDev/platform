import { expect, it } from "vitest";
import { qualityCommand } from "#hooks/command.ts";

it.for([
	{
		command: ["node", "--conditions=@shivaedev/source", "tools/quality.ts"],
		ran: "a file in the repository, with its Node options",
		script: "/repo/tools/quality.ts",
	},
	{ command: ["node_modules/.bin/quality"], ran: "an installed package", script: "/repo/node_modules/@shivaedev/quality/dist/cli.js" },
	{ command: ["node_modules/.bin/quality"], ran: "a file outside the repository", script: "/cache/dlx/quality/dist/cli.js" },
])("Git runs quality the way it ran from $ran", ({ command, script }) => {
	expect(qualityCommand("/repo", { options: ["--conditions=@shivaedev/source"], script })).toStrictEqual(command);
});
