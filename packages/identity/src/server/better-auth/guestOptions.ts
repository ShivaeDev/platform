import type { BetterAuthOptions } from "better-auth";
import { anonymous } from "better-auth/plugins/anonymous";

// People who try the app without an address or a password. Each starts with this name and holds this role, and leaves after a day.
export interface Guests<TRole extends string = string> {
	readonly name: string;
	readonly role: TRole;
}

// The plugin deletes a guest's row by itself when they sign up, past the account deletion that also removes what they own.
export function guestOptions<TOptions extends Pick<BetterAuthOptions, "plugins">>(options: TOptions, { name }: Guests): TOptions {
	return { ...options, plugins: [...(options.plugins ?? []), anonymous({ disableDeleteAnonymousUser: true, generateName: () => name })] };
}
