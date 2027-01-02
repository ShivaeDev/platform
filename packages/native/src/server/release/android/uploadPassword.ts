import { Effect, Redacted } from "effect";
import type { NativeApp } from "#NativeApp.ts";
import { buildTool } from "#server/release/buildTool.ts";
import { refuse } from "#server/release/Refused.ts";
import { requiredSetting } from "#server/release/setting.ts";

const fromOnePassword = Effect.fn("Native.fromOnePassword")(function* () {
	const reference = yield* requiredSetting(
		"ANDROID_SIGNING_PASSWORD_REFERENCE",
		"where 1Password has the keystore's password, such as op://Releases/Notes upload key/password; only a Mac has it in its Keychain",
	);
	const { stdout } = yield* buildTool("Reading 1Password", "op", ["read", reference]).pipe(
		Effect.catchTag("ReleaseFailed", ({ message, notInstalled }) =>
			refuse(
				notInstalled === undefined
					? `Let 1Password's service account read ${reference}, and set OP_SERVICE_ACCOUNT_TOKEN to its token. ${message.replaceAll("\n", " ")}`
					: "Install 1Password's command op, which reads the keystore's password: https://www.1password.dev/cli/install-server",
			),
		),
	);
	return stdout;
});

// The password of the upload key: on a Mac from its login Keychain, and on a computer without one from 1Password.
export const uploadPassword = Effect.fn("Native.uploadPassword")(function* (app: NativeApp, alias: string) {
	const service = `${app.id}-android-upload`;
	const found = yield* buildTool("Reading the Keychain", "security", ["find-generic-password", "-s", service, "-a", alias, "-w"]).pipe(
		Effect.map(({ stdout }) => stdout),
		Effect.catchTag("ReleaseFailed", ({ message, notInstalled }) =>
			notInstalled === undefined
				? refuse(
						`Unlock this Mac's login Keychain and allow the access if the keystore's password is in it. ${message.replaceAll("\n", " ")} If it is not, put it there: security add-generic-password -s ${service} -a ${alias} -w`,
					)
				: fromOnePassword(),
		),
	);
	return Redacted.make(found.trim());
});
