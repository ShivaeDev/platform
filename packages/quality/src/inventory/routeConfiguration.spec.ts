import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { qualityInstalled, repositoryHas, repositoryStory } from "#test/repositoryStory.ts";
import { CLI_TIMEOUT } from "#testing/adapters/cli.ts";
import { withMatchers } from "#testing/assertThat.ts";

const PLUGIN = 'import { tanstackRouter } from "@tanstack/router-plugin/vite"; ';

const UNREADABLE = [
	["malformed", "tsr.config.json", "{", "cannot read routes from"],
	["directory", "tsr.config.json", '{"routesDirectory":1}', "routesDirectory"],
	["pattern", "tsr.config.json", '{"routeFileIgnorePattern":"["}', "cannot resolve TanStack Router folders"],
	["computed", "vite.config.ts", `${PLUGIN}tanstackRouter(options);`, "Use literal TanStack Router options"],
	["spread", "vite.config.ts", `${PLUGIN}tanstackRouter({ ...options });`, "Move spread TanStack Router options"],
] as const;

repositoryStory.it(
	"lint stops when it cannot tell which files are routes, and says what to change in the router's configuration",
	[
		qualityInstalled(),
		repositoryHas(
			...UNREADABLE.flatMap(([folder, file, content]) => [
				{ content, path: `${folder}/${file}` },
				{ content: "export default {};\n", path: `${folder}/quality.config.ts` },
			]),
		),
	],
	function* ({ runs }) {
		yield* withMatchers((expect) =>
			outcomes(
				UNREADABLE.map(
					([folder, , , problem]) =>
						[
							folder,
							() => runs("lint", "--config", `${folder}/quality.config.ts`),
							expect.objectContaining({ outcome: "invalid" as const, stderr: expect.stringContaining(problem) }),
						] as const,
				),
			),
		);
	},
	CLI_TIMEOUT,
);
