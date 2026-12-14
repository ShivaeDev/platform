import { Effect, Option, Redacted } from "effect";
import type { NativeApp } from "#NativeApp.ts";
import { type Certificate, readCertificate } from "#server/release/adapters/readCertificate.ts";
import { javaTool } from "#server/release/android/javaTool.ts";
import { buildTool } from "#server/release/buildTool.ts";
import { keyFile } from "#server/release/keyFile.ts";
import { refuse } from "#server/release/Refused.ts";
import { requiredSetting } from "#server/release/setting.ts";

export interface UploadKey {
	readonly alias: string;
	readonly certificate: Certificate;
	readonly password: Redacted.Redacted;
	readonly store: string;
}

// Google Play takes no key whose certificate ends earlier, and none that is shorter.
const PLAY_NEEDS_UNTIL = Date.parse("2033-10-23T00:00:00Z");
const RSA_BITS = 2048;
const PASSWORD = "ANDROID_UPLOAD_PASSWORD";

const keystorePassword = Effect.fn("Native.keystorePassword")(function* (app: NativeApp, alias: string) {
	const service = `${app.id}-android-upload`;
	return yield* buildTool("Reading the Keychain", "security", ["find-generic-password", "-s", service, "-a", alias, "-w"]).pipe(
		Effect.map(({ stdout }) => Redacted.make(stdout.trim())),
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
		Effect.catchTag("ReleaseFailed", ({ message }) =>
			refuse(`The key ${alias} in ${store} cannot be used with the password in the Keychain. ${message.replaceAll("\n", " ")}`),
		),
	);
});

export const uploadKey = Effect.fn("Native.uploadKey")(function* (root: string, app: NativeApp) {
	const file = yield* requiredSetting("ANDROID_SIGNING_STORE_FILE", "the path of the keystore with your upload key");
	const alias = yield* requiredSetting("ANDROID_SIGNING_KEY_ALIAS", "the alias of the upload key in its keystore");
	const store = yield* keyFile(root, file, "keystore");
	const password = yield* keystorePassword(app, alias);
	const certificate = yield* readCertificate((yield* openKeystore(store, alias, password)).stdout);
	if (Option.isNone(certificate) || certificate.value.rsaBits < RSA_BITS || certificate.value.expiresAt < PLAY_NEEDS_UNTIL) {
		return yield* refuse(
			`Make a new upload key; Google Play takes an RSA key of at least ${RSA_BITS} bits whose certificate is valid beyond 22 October 2033, and ${alias} is not one`,
		);
	}
	return { alias, certificate: certificate.value, password, store } satisfies UploadKey;
});
