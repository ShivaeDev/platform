import { Effect, FileSystem, Redacted } from "effect";
import { certificateIn } from "#server/release/adapters/certificateIn.ts";
import { allPassed } from "#server/release/allPassed.ts";
import { javaTool } from "#server/release/android/javaTool.ts";
import { buildTool } from "#server/release/buildTool.ts";
import { keyFile } from "#server/release/keyFile.ts";
import { refuse } from "#server/release/Refused.ts";
import { requiredSetting } from "#server/release/setting.ts";

export interface UploadKey {
	readonly alias: string;
	readonly fingerprint: string;
	readonly password: Redacted.Redacted;
	readonly passwordFile: string;
	readonly store: string;
}

// Opens the keystore and uses the key as Gradle will after some minutes of compiling. A certificate request needs the private key.
const openKeystore = Effect.fn("Native.openKeystore")(function* ({ alias, password, passwordFile, store }: Omit<UploadKey, "fingerprint">) {
	const keytool = yield* javaTool("keytool");
	const opened = ["-J-Duser.language=en", "-keystore", store, "-alias", alias, "-storepass:file", passwordFile];
	const options = { secrets: [password] };
	return yield* buildTool("Opening the keystore", keytool, ["-certreq", ...opened, "-keypass:file", passwordFile], options).pipe(
		Effect.andThen(buildTool("Reading the upload key's certificate", keytool, ["-list", "-rfc", ...opened], options)),
		Effect.flatMap(({ stdout }) => certificateIn(stdout)),
		Effect.catchTag("ReleaseFailed", ({ message }) =>
			refuse(`The key ${alias} in ${store} cannot be used with the password in ${passwordFile}. ${message.replaceAll("\n", " ")}`),
		),
	);
});

const keystore = Effect.fn("Native.keystore")(function* (root: string) {
	const fs = yield* FileSystem.FileSystem;
	const store = yield* keyFile(
		root,
		yield* requiredSetting("ANDROID_SIGNING_STORE_FILE", "the path of the keystore with your upload key"),
		"keystore",
	);
	const passwordFile = yield* keyFile(root, store.replace(/\.[^./]+$/u, "").concat(".password"), "file with the keystore's password");
	return { password: Redacted.make((yield* fs.readFileString(passwordFile)).trim()), passwordFile, store };
});

export const uploadKey = Effect.fn("Native.uploadKey")(function* (root: string) {
	const { alias, files } = yield* Effect.fromResult(
		allPassed(
			yield* Effect.all(
				{ alias: requiredSetting("ANDROID_SIGNING_KEY_ALIAS", "the alias of the upload key in its keystore"), files: keystore(root) },
				{ mode: "result" },
			),
		),
	);
	const key = { ...files, alias };
	return { ...key, fingerprint: yield* openKeystore(key) } satisfies UploadKey;
});
