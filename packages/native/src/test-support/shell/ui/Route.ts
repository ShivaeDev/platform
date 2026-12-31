import { Schema } from "effect";
import { Route } from "effect/ui";

export const Returning = { returnTo: Schema.optional(Schema.String) };

export const ShellRoute = Route.union({
	Conversation: Route.make("/conversation"),
	Join: Route.make("/join/:code", { params: { code: Schema.String }, search: { token: Schema.optional(Schema.String) } }),
	List: Route.make("/"),
	Missing: Route.make("/*"),
	Reminders: Route.make("/reminders"),
	Settings: Route.make("/settings"),
	SignIn: Route.make("/sign-in", { search: Returning }),
});
