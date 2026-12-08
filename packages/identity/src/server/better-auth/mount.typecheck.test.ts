import type { BetterAuthOptions } from "better-auth";
import { Config, Redacted } from "effect";
import { defineAuth } from "#server/better-auth/define.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";

export const named = betterAuthMount(defineAuth({ options: {} }), { secret: Config.Redacted("SESSION_SECRET") });

export const fixed = betterAuthMount({ options: {} }, { secret: Config.succeed(Redacted.make("typecheck-only-secret-at-least-32-characters")) });

// @ts-expect-error The secret reaches the mount only through its Config.
export const declared = defineAuth({ options: { secret: "typecheck-only-secret-at-least-32-characters" } });

// @ts-expect-error The secret reaches the mount only through its Config.
export const inline = betterAuthMount({ options: { secret: "typecheck-only-secret-at-least-32-characters" } });

export function appAuth<const TOptions extends Omit<BetterAuthOptions, "secret">>(options: TOptions) {
	return betterAuthMount(defineAuth({ options }));
}
