import { Console, Effect, Option, Path } from "effect";
import { Argument, Command, Flag } from "effect/cli";
import { DevelopmentHost } from "#DevelopmentHost.ts";
import { PLATFORMS } from "#projects/platform.ts";
import { sync } from "#sync.ts";

const host = Flag.String("host").pipe(
	Flag.withSchema(DevelopmentHost),
	Flag.optional,
	Flag.withDescription(
		"Make a development build that talks to a server on this computer, such as http://localhost:3000, instead of the declared origin. Such projects build no release; sync without it returns to the origin",
	),
);

function developmentNotice(address: string): readonly string[] {
	const { port } = new URL(address);
	return [
		`This is a development build: the app talks to ${address}, and the projects build no release. Run shivaedev-native sync without --host to return to the declared origin`,
		`An Android phone or emulator reaches that server after: adb reverse tcp:${port} tcp:${port}`,
	];
}

export const syncCommand = Command.make(
	"sync",
	{ host, platform: Argument.Literals("platform", PLATFORMS).pipe(Argument.optional) },
	Effect.fnUntraced(function* (options) {
		const path = yield* Path.Path;
		const address = Option.getOrUndefined(options.host);
		const projects = yield* sync(path.resolve(), Option.match(options.platform, { onNone: () => PLATFORMS, onSome: (one) => [one] }), address);
		for (const { changed, platform: name } of projects) {
			yield* Console.log(`${name}/: ${changed ? "written" : "current"}`);
		}
		for (const line of address === undefined ? [] : developmentNotice(address)) {
			yield* Console.log(line);
		}
	}),
).pipe(
	Command.withDescription(
		"Write the Android and iOS projects and capacitor.config.json that src/nativeApp.ts in the current directory declares, build the page with Vite and link it and the Capacitor plugins into them. Name a platform to write only its project",
	),
);

export const nativeCommand = Command.make("shivaedev-native").pipe(Command.withSubcommands([syncCommand]));
