import { join } from "node:path";
import { NodeServices } from "@effect/platform-node";
import { Effect } from "effect";
import { storyKit } from "@shivaedev/test-story/server/storyKit.ts";
import { CreateAppError } from "#CreateAppError.ts";
import { scriptOutcome } from "#test/answers.ts";
import { appReadouts } from "#test/appReadouts.ts";
import { appFolder } from "#test/cli.ts";
import { createEngine } from "#test/createEngine.ts";
import { appScript } from "#test/environment.ts";
import { createAppIn } from "#test/generate.ts";
import { generatedReadouts } from "#test/generatedReadouts.ts";
import { railwayReadouts } from "#test/railwayReadouts.ts";
import { resourceActions } from "#test/resourceActions.ts";
import { templateReadouts } from "#test/templateReadouts.ts";
import { typecheckAgainstWorkspace } from "#test/typecheckAgainstWorkspace.ts";

export type Flag = "--minimal" | "--no-git";

export const application = storyKit({
	after: {
		*installation(engine) {
			yield* appFolder(engine.root, engine.options);
		},
	},
	*create() {
		return yield* createEngine();
	},
	inspect: ({ answers, app, options, printed, root }) => ({ answers, app, options, printed, root }),
	layer: NodeServices.layer,
	name: "generated app",
	stages: ["template", "installation", "workspace", "generated", "app"],
	verbs: (engine, story) => {
		function target() {
			return join(engine.root, engine.app);
		}
		return {
			...appReadouts(target),
			...railwayReadouts(target),
			...resourceActions(engine, story),
			...generatedReadouts(engine, target),
			...templateReadouts(engine),
			answer: () => Effect.sync(() => engine.answers.at(-1) ?? "create-app has not run"),
			createApp: (folder: string, ...flags: readonly Flag[]) => {
				story.tell(`create-app ${[folder, ...flags].join(" ")}`);
				return createAppIn(engine, [folder, ...flags]);
			},
			migrate: () =>
				Effect.suspend(() => {
					story.tell("the app applies its registered migrations");
					return Effect.map(appScript(target(), "migrate"), scriptOutcome);
				}),
			pack: () =>
				Effect.suspend(() => {
					story.tell("the template source is packed");
					return engine.source.pack();
				}).pipe(
					Effect.map(() => "packed"),
					Effect.catchTag("CreateAppError", (error) =>
						Effect.succeed(`refused: ${error.message}${error.cause instanceof CreateAppError ? `: ${error.cause.message}` : ""}`),
					),
				),
			publishedVersions: (versions: Readonly<Record<string, string>>) =>
				Effect.sync(() => {
					story.tell(`published-versions.json names ${Object.keys(versions).join(", ")}`);
					engine.source.files({ "published-versions.json": JSON.stringify(versions) });
				}),
			typecheck: () => typecheckAgainstWorkspace(target(), engine.source.starter, story),
		};
	},
});
