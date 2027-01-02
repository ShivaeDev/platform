import { Effect, Redacted } from "effect";
import type { NativeApp } from "#NativeApp.ts";
import { certificateIn } from "#server/release/adapters/certificateIn.ts";
import { allPassed } from "#server/release/allPassed.ts";
import { javaTool } from "#server/release/android/javaTool.ts";
import { uploadPassword } from "#server/release/android/uploadPassword.ts";
import { buildTool } from "#server/release/buildTool.ts";
import { keyFile } from "#server/release/keyFile.ts";
import { refuse } from "#server/release/Refused.ts";
import { requiredSetting } from "#server/release/setting.ts";

export interface UploadKey {
	readonly alias: string;
	readonly fingerprint: string;
	readonly password: Redacted.Redacted;
	readonly store: string;
}

// The variable in which Java's keytool and Gradle get the password.
export const PASSWORD = "ANDROID_UPLOAD_PASSWORD";

const signingKey = Effect.fn("Native.signingKey")(function* (app: NativeApp) {
	const alias = yield* requiredSetting("ANDROID_SIGNING_KEY_ALIAS", "the alias of the upload key in its keystore");
	return { alias, password: yield* uploadPassword(app, alias) };
});

// Opens the keystore and uses the key as Gradle will after some minutes of compiling. A certificate request needs the private key.
const openKeystore = Effect.fn("Native.openKeystore")(function* (store: string, alias: string, password: Redacted.Redacted) {
	const keytool = yield* javaTool("keytool");
	const opened = ["-J-Duser.language=en", "-keystore", store, "-alias", alias, "-storepass:env", PASSWORD];
	const options = { env: { [PASSWORD]: Redacted.value(password) }, secrets: [password] };
	return yield* buildTool("Opening the keystore", keytool, ["-certreq", ...opened, "-keypass:env", PASSWORD], options).pipe(
		Effect.andThen(buildTool("Reading the upload key's certificate", keytool, ["-list", "-rfc", ...opened], options)),
		Effect.flatMap(({ stdout }) => certificateIn(stdout)),
		Effect.catchTag("ReleaseFailed", ({ message }) =>
			refuse(`The key ${alias} in ${store} cannot be used with its password. ${message.replaceAll("\n", " ")}`),
		),
	);
});

const keystoreFile = Effect.fn("Native.keystoreFile")(function* (root: string) {
	return yield* keyFile(root, yield* requiredSetting("ANDROID_SIGNING_STORE_FILE", "the path of the keystore with your upload key"), "keystore");
});

export const uploadKey = Effect.fn("Native.uploadKey")(function* (root: string, app: NativeApp) {
	const { file: store, key } = yield* Effect.fromResult(
		allPassed(yield* Effect.all({ file: keystoreFile(root), key: signingKey(app) }, { mode: "result" })),
	);
	const { alias, password } = key;
	return { alias, fingerprint: yield* openKeystore(store, alias, password), password, store } satisfies UploadKey;
});
