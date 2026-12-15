import { Effect, Path } from "effect";
import { Argument, Command } from "effect/cli";
import { makeKeys } from "#server/feed/makeKeys.ts";
import { publishPage } from "#server/feed/publishPage.ts";
import { SIGNING_KEY } from "#server/feed/signingKey.ts";

const build = Command.make(
	"build",
	{},
	Effect.fnUntraced(function* () {
		yield* publishPage((yield* Path.Path).resolve());
	}),
).pipe(
	Command.withDescription(
		`Build the phone's page into dist-updates/ with its archive and the signed release, for the host to serve. It signs with the key in ${SIGNING_KEY} and makes no update without it`,
	),
);

const keys = Command.make(
	"keys",
	{ file: Argument.String("file").pipe(Argument.withDescription("Where to write the private key, outside the repository")) },
	({ file }) => makeKeys(file),
).pipe(
	Command.withDescription(
		"Make the key pair that signs updates. The private key goes into the file, and the public key is printed for src/nativeApp.ts",
	),
);

export const updatesCommand = Command.make("updates").pipe(
	Command.withDescription("Publish the app's page to the phones that have it, without a store release"),
	Command.withSubcommands([build, keys]),
);
