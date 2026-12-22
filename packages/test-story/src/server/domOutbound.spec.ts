import { outcomes } from "#server/outcomes.ts";
import { domEnvironment } from "#test/domEnvironment.ts";
import { storyRunner } from "#test/storyRunner.ts";

storyRunner.it(
	"fails a DOM story whose host, document or redirect calls a host its kit does not list, even when the application catches the error",
	[],
	function* ({ message, run }) {
		yield* run("unroutedDomStories", domEnvironment);

		yield* outcomes(
			(
				[
					["Contained DOM Story: refuses host fetch even when the host catches it", "unrouted-host.test"],
					["Contained DOM Story: refuses document fetch even when the document catches it", "unrouted-document.test"],
					["Contained DOM Story: refuses an unrouted redirect destination", "unrouted-redirect.test"],
					["Network Enabled DOM Story: refuses Node-only network passthrough", "unrouted-opt-in.test"],
				] as const
			).map(
				([name, host]) =>
					[
						name,
						() => message(name),
						[
							`test-story refused an outbound request to ${host}`,
							"help: Add this hostname to the story kit's outbound map and point it at a fake server. Only loopback requests may run",
							"      without a route.",
						].join("\n"),
					] as const,
			),
		);
	},
);
