import { Effect, Path, Schema } from "effect";
import { Argument, Command, Flag } from "effect/cli";
import { PLATFORMS } from "#projects/platform.ts";
import { readDeclaration } from "#readDeclaration.ts";
import { release } from "#server/release/release.ts";

const Version = Schema.String.check(Schema.isPattern(/^\d+\.\d+\.\d+$/u, { expected: "a version of three numbers, such as 1.2.0" }));

const Build = Schema.Int.check(Schema.isGreaterThan(0));

const build = Flag.Int("build").pipe(
	Flag.withSchema(Build),
	Flag.withDescription("The number by which the store tells builds apart, higher than every number it already has"),
);

const version = Flag.String("version").pipe(Flag.withSchema(Version), Flag.withDescription("The version people see, such as 1.2.0"));

const dryRun = Flag.Boolean("dry-run").pipe(
	Flag.withDefault(false),
	Flag.withDescription("Check, build and sign as a release does, and upload nothing"),
);

export const releaseCommand = Command.make(
	"release",
	{ build, dryRun, platform: Argument.Literals("platform", PLATFORMS), version },
	Effect.fnUntraced(function* ({ platform, ...options }) {
		const path = yield* Path.Path;
		const root = path.resolve();
		yield* release(platform, { ...options, app: yield* readDeclaration(root), root });
	}),
).pipe(
	Command.withDescription(
		"Build the app that src/nativeApp.ts in the current directory declares, sign it, check the signed file and upload it to the testers of Google Play's internal testing or of TestFlight. It names no other track",
	),
);
