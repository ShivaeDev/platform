import { Effect, Redacted, Result } from "effect";
import type { NativeApp } from "#NativeApp.ts";
import { certificateIn } from "#server/release/adapters/certificateIn.ts";
import { javaTool } from "#server/release/android/javaTool.ts";
import { buildTool } from "#server/release/buildTool.ts";
import { keyFile } from "#server/release/keyFile.ts";
import { refuse } from "#server/release/Refused.ts";
import { refuseProblems } from "#server/release/refuseProblems.ts";
import { requiredSetting } from "#server/release/setting.ts";

export interface UploadKey {
	readonly alias: string;
	// Its fingerprint.
	readonly certificate: string;
	readonly password: Redacted.Redacted;
	readonly store: string;
}

const PASSWORD = "ANDROID_UPLOAD_PASSWORD";

// The name of the key and the password that opens the keystore and the key.
const keychainEntry = Effect.fn("Native.keychainEntry")(function* (app: NativeApp) {
	const alias = yield* requiredSetting("ANDROID_SIGNING_KEY_ALIAS", "the alias of the upload key in its keystore");
	const service = `${app.id}-android-upload`;
	return yield* buildTool("Reading the Keychain", "security", ["find-generic-password", "-s", service, "-a", alias, "-w"]).pipe(
		Effect.map(({ stdout }) => ({ alias, password: Redacted.make(stdout.trim()) })),
		Effect.catchTag("ReleaseFailed", ({ message }) =>
			refuse(
				`Unlock this Mac's login Keychain and allow the access if the keystore's password is in it. ${message.replaceAll("\n", " ")} If it is not, put it there: security add-generic-password -s ${service} -a ${alias} -w`,
			),
		),
	);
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
			refuse(`The key ${alias} in ${store} cannot be used with the password in the Keychain. ${message.replaceAll("\n", " ")}`),
		),
	);
});

const keystoreFile = Effect.fn("Native.keystoreFile")(function* (root: string) {
	return yield* keyFile(root, yield* requiredSetting("ANDROID_SIGNING_STORE_FILE", "the path of the keystore with your upload key"), "keystore");
});

export const uploadKey = Effect.fn("Native.uploadKey")(function* (root: string, app: NativeApp) {
	const checks = yield* Effect.all({ file: keystoreFile(root), key: keychainEntry(app) }, { mode: "result" });
	yield* refuseProblems(checks);
	const { file: store, key } = yield* Effect.fromResult(Result.all(checks));
	const { alias, password } = key;
	return { alias, certificate: yield* openKeystore(store, alias, password), password, store } satisfies UploadKey;
});
