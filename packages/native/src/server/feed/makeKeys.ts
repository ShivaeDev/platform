import { Console, Effect, FileSystem, Path, Redacted } from "effect";
import { Base64 } from "effect/encoding";
import { Jwk } from "effect/jose";
import { runCommand } from "@shivaedev/command/runCommand.ts";
import { PublishFailed } from "#feed/PublishFailed.ts";
import { SIGNING_KEY } from "#feed/signingKey.ts";
import { signatures } from "#feed/verifyRelease.ts";

// The folder of the repository that the place is in, if it is in one.
const repositoryOf = Effect.fn("Native.repositoryOf")(function* (folder: string) {
	const { exitCode, stdout } = yield* runCommand("git", ["rev-parse", "--show-toplevel"], { cwd: folder, extendEnv: true }).pipe(
		Effect.catchReason("PlatformError", "NotFound", () => Effect.succeed({ exitCode: 1, stdout: "" })),
	);
	return exitCode === 0 ? stdout.trim() : undefined;
});

// Writes the private half where the person says and names the place, never the key.
export const makeKeys = Effect.fn("Native.makeKeys")(function* (file: string) {
	const fs = yield* FileSystem.FileSystem;
	const path = yield* Path.Path;
	const place = path.resolve(file);
	const folder = path.dirname(place);
	yield* fs.makeDirectory(folder, { mode: 0o700, recursive: true });
	const repository = yield* repositoryOf(folder);
	if (repository !== undefined) {
		return yield* new PublishFailed({
			message: `Choose a file outside the repository ${repository}, where one careless commit would publish the key`,
		});
	}
	const pair = yield* Jwk.generateKeyPair({ algorithm: "RS256", modulusLength: 2048 });
	const privateKey = yield* Jwk.exportPkcs8(yield* Jwk.importPrivate(pair.privateKey, "RS256"), { format: "pem" });
	const publicKey = Base64.encode(yield* Jwk.exportSpki(yield* Jwk.importPublic(pair.publicKey, "RS256")));
	yield* fs.writeFileString(place, Redacted.value(privateKey), { flag: "wx", mode: 0o600 }).pipe(
		Effect.catchReason("PlatformError", "AlreadyExists", () =>
			Effect.fail(
				new PublishFailed({
					message: `${place} exists, and this command replaces no key, because the phones that trust it could take no update any more`,
				}),
			),
		),
	);
	yield* Console.log(
		[
			`The private key is in ${place}. Set the variable ${SIGNING_KEY} to the content of that file as a secret of the build that makes updates, where the running site cannot read it, and keep a copy in a password manager. Never commit it.`,
			"The public key belongs in src/nativeApp.ts, with the numbers of the first store builds that take updates:",
			`updates: { minimumBuild: { android: 1, ios: 1 }, publicKey: "${publicKey}" },`,
		].join("\n"),
	);
}, Effect.provide(signatures));
