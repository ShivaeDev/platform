import type { BetterAuthOptions } from "better-auth";
import { Config, ConfigProvider, Effect } from "effect";

const wrong = {
	mails: "Give betterAuthMount the `emails` of authEmailQueue, because `codes` are sent by mail",
	ownCodes: "Take emailOTP() out of the plugins and write `codes: true` in defineAuth, which lets a code in only where somebody asked for it",
	passwords: "Take `emailAndPassword` out of defineAuth, because with `codes` nobody has a password",
	secondFactor: "Take twoFactor() or `codes` out of defineAuth, because a code opens the account without the second factor",
	usernames: "Take username() or `codes` out of defineAuth, because a username signs in with a password",
} as const;
type Wrong = typeof wrong;

type TakesPasswords<TOptions> = TOptions extends { readonly emailAndPassword: { readonly enabled: infer TEnabled } }
	? true extends TEnabled
		? true
		: false
	: false;
type PluginIds<TOptions> = TOptions extends { readonly plugins: readonly { readonly id: infer TId }[] } ? TId : never;

// The types leave open whether an app has codes where a test takes them as a setting. Its start decides then.
export type MisusedCodes<TCodes, TOptions> = undefined extends TCodes
	? never
	: TakesPasswords<TOptions> extends true
		? Wrong["passwords"]
		: "two-factor" extends PluginIds<TOptions>
			? Wrong["secondFactor"]
			: "username" extends PluginIds<TOptions>
				? Wrong["usernames"]
				: never;
export type UnsentCodes<TCodes, TGiven> = undefined extends TCodes ? never : "emails" extends TGiven ? never : Wrong["mails"];

interface Declared {
	readonly codes?: true | undefined;
	readonly options: Pick<BetterAuthOptions, "emailAndPassword" | "plugins">;
}

interface Mount {
	readonly emails?: unknown;
}

function misuse({ codes, options }: Declared, { emails }: Mount) {
	const plugins = new Set(options.plugins?.map(({ id }) => id));
	if (plugins.has("email-otp")) {
		return wrong.ownCodes;
	}
	return (
		codes === true
		&& ((emails === undefined && wrong.mails)
			|| (options.emailAndPassword?.enabled === true && wrong.passwords)
			|| (plugins.has("two-factor") && wrong.secondFactor)
			|| (plugins.has("username") && wrong.usernames))
	);
}

// What would leave people outside, let a code past a second factor, or keep an old password open. The compiler says the same where it can see it.
export function misusedCodes(declared: Declared, mount: Mount) {
	const message = misuse(declared, mount);
	return message === false ? Effect.void : Effect.fail(new Config.ConfigError(new ConfigProvider.SourceError({ message })));
}
