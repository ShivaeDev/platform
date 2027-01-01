import type { Effect } from "effect";
import type { PasswordUser } from "#server/UserProvisioning.ts";

type Person<TCodes> = [TCodes] extends [true] ? Omit<PasswordUser, "password"> & { readonly password?: never } : Required<PasswordUser>;

export interface SeedOptions<TRole extends string, E, R, TCodes = undefined> {
	readonly run: Effect.Effect<unknown, E, R>;
	readonly users: readonly (Person<TCodes> & { readonly role: NoInfer<TRole> })[];
}
