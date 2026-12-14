import { Console, Effect, Option, Path } from "effect";
import { Argument, Command } from "effect/cli";
import { PLATFORMS } from "#projects/platform.ts";
import { sync } from "#sync.ts";

export const syncCommand = Command.make("sync", { platform: Argument.Literals("platform", PLATFORMS).pipe(Argument.optional) }, ({ platform }) =>
	Effect.gen(function* () {
		const path = yield* Path.Path;
		const projects = yield* sync(path.resolve(), Option.match(platform, { onNone: () => PLATFORMS, onSome: (one) => [one] }));
		for (const { changed, platform: name } of projects) {
			yield* Console.log(`${name}/: ${changed ? "written" : "current"}`);
		}
	}),
).pipe(
	Command.withDescription(
		"Write the Android and iOS projects and capacitor.config.json that src/nativeApp.ts in the current directory declares, build the page with Vite and link it and the Capacitor plugins into them. Name a platform to write only its project",
	),
);

export const nativeCommand = Command.make("shivaedev-native").pipe(Command.withSubcommands([syncCommand]));
