import { Context } from "effect";

export interface TypedEmail {
	value: string;
}

// What a visitor typed as their address goes with them from sign-in to sign-up and to a forgotten password, and with the visitor it is gone.
export const VisitorEmail = Context.Reference<TypedEmail | undefined>("@shivaedev/client/VisitorEmail", { defaultValue: () => undefined });
