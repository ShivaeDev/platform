import { Effect } from "effect";
import { outcomes } from "#server/outcomes.ts";
import { domEnvironment } from "#test/domEnvironment.ts";
import { storyRunner } from "#test/storyRunner.ts";

storyRunner.it(
	"fails a DOM story whose host, document or redirect fetches an outside host without a fake, even when the application catches the error",
	[],
	function* ({ message, run }) {
		yield* run("unroutedDomStories", domEnvironment);

		yield* outcomes(
			(
				[
					["Contained DOM Story: refuses host fetch even when the host catches it", "https://unrouted-host.test"],
					["Contained DOM Story: refuses document fetch even when the document catches it", "https://unrouted-document.test"],
					["Contained DOM Story: refuses an unrouted redirect destination", "https://unrouted-redirect.test"],
				] as const
			).map(
				([name, origin]) => [name, () => message(name).pipe(Effect.map((text) => text?.split("\n")[0])), `This story fetched ${origin}.`] as const,
			),
		);
	},
);
