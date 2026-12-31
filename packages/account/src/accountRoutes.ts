import { Schema } from "effect";
import { Route } from "effect/ui";

const Text = Schema.optionalKey(Schema.String);

// The addresses of `accountPages`. The mails about an account lead to two of them.
export const accountRoutes = {
	ConfirmEmail: Route.make("/confirm-email", { search: { "callbackURL": Text, step: Text, token: Text } }),
	ResetPassword: Route.make("/reset-password", { search: { done: Text, returnTo: Text, token: Text } }),
	SignIn: Route.make("/sign-in", { search: { returnTo: Text } }),
	SignUp: Route.make("/sign-up", { search: { returnTo: Text } }),
};

export type AccountRoutes = Route.Union<typeof accountRoutes>["Type"];
export type RouteOf<TTag extends AccountRoutes["_tag"]> = Extract<AccountRoutes, { readonly _tag: TTag }>;
