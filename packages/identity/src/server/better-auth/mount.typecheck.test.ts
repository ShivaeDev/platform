import type { BetterAuthOptions } from "better-auth";
import { defineAuth } from "#server/better-auth/define.ts";
import { betterAuthMount } from "#server/better-auth/mount.ts";

// @ts-expect-error The secret reaches the mount only through BETTER_AUTH_SECRET.
export const declared = defineAuth({ options: { secret: "typecheck-only-secret-at-least-32-characters" } });

// @ts-expect-error The secret reaches the mount only through BETTER_AUTH_SECRET.
export const inline = betterAuthMount({ options: { secret: "typecheck-only-secret-at-least-32-characters" } });

export function appAuth<const TOptions extends Omit<BetterAuthOptions, "secret">>(options: TOptions) {
	return betterAuthMount(defineAuth({ options }));
}
