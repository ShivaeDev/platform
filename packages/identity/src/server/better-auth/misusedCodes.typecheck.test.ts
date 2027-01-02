import { twoFactor } from "better-auth/plugins/two-factor";
import { username } from "better-auth/plugins/username";
import { Effect } from "effect";
import { expectTypeOf } from "vitest";
import { defineAuth } from "#server/better-auth/define.ts";
import type { BetterAuthEmails } from "#server/better-auth/emails.ts";
import type { MisusedCodes } from "#server/better-auth/misusedCodes.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";
import { Roles } from "#test/app/roles.ts";

declare const emails: BetterAuthEmails<"the mail queue">;
declare const setting: true | undefined;
const codes = true;

const Coded = defineAuth({ codes, options: {} });
const Club = defineAuth({ codes, defaultRole: "member", guests: { name: "Guest", role: "member" }, options: {}, roles: Roles, signUp: false });
export const mounted = [betterAuthMount(Coded, { emails }), betterAuthMount(Club, { emails, prepareGuest: Effect.void })];
expectTypeOf<Effect.Services<(typeof mounted)[number]>>().toExtend<"the mail queue" | Effect.Services<ReturnType<typeof betterAuthMount>>>();

// A password that is switched off, and a test that takes the codes as a setting.
export const off = defineAuth({ codes, options: { emailAndPassword: { enabled: false } } });
export const open = betterAuthMount(defineAuth({ codes: setting, options: { emailAndPassword: { enabled: true } } }));

const emailAndPassword = { enabled: true };
const apart = { emailAndPassword, plugins: [twoFactor()] };

// @ts-expect-error A code beside a password makes the password pointless.
export const both = defineAuth({ codes, options: { emailAndPassword: { enabled: true } } });
// @ts-expect-error Options that were built apart say only that the password may be on.
export const spread = defineAuth({ codes, defaultRole: "member", options: { ...apart, plugins: [] }, roles: Roles });
// @ts-expect-error A code opens the account past the second factor.
export const secondFactor = defineAuth({ codes, options: { plugins: [twoFactor()] } });
// @ts-expect-error A username still takes the password from before the codes.
export const usernames = defineAuth({ codes, options: { plugins: [username()] } });
// @ts-expect-error `signUp: false` beside the options closes every way, and this only the one with a password.
export const halfClosed = defineAuth({ options: { emailAndPassword: { disableSignUp: true, enabled: true } } });
// @ts-expect-error Better Auth ignores this one, and the app stays open to everybody.
export const openByMistake = defineAuth({ codes, options: { signUp: false } });
// @ts-expect-error Better Auth ignores this one, and nobody gets in.
export const codesInside = defineAuth({ options: { codes } });
// @ts-expect-error Nobody would get a code.
export const noMails = betterAuthMount(Coded);
// @ts-expect-error Nobody would get a code, and the mount has other settings.
export const noMailsNamed = betterAuthMount(Club, { prepareGuest: Effect.void });
// @ts-expect-error A password comes back where the server mounts what the app declared.
export const later = betterAuthMount({ ...Coded, options: { emailAndPassword } }, { emails });

type Codes = typeof codes;
expectTypeOf<
	MisusedCodes<Codes, typeof apart>
>().toEqualTypeOf<"Take `emailAndPassword` out of defineAuth, because with `codes` nobody has a password">();
expectTypeOf<
	MisusedCodes<Codes, Pick<typeof apart, "plugins">>
>().toEqualTypeOf<"Take twoFactor() or `codes` out of defineAuth, because a code opens the account without the second factor">();

// The checks leave the types that Better Auth gives to a callback in the options.
export const callbacks = defineAuth({
	codes,
	options: {
		databaseHooks: { user: { create: { before: (user) => Promise.resolve({ data: { name: user.name.trim() } }) } } },
		plugins: [{ id: "own", init: ({ appName }) => ({ context: { appName: appName.trim() } }) }],
	},
});
