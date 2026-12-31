import { Schema } from "effect";
import { Route } from "effect/ui";

const Returning = { returnTo: Schema.optional(Schema.String) };

export const NotesRoute = Route.union({
	Account: Route.make("/account"),
	Everything: Route.make("/everything"),
	Find: Route.make("/find", { search: { text: Schema.optional(Schema.String) } }),
	Help: Route.make("/help"),
	List: Route.make("/", { search: { from: Schema.optional(Schema.String) } }),
	Missing: Route.make("/*"),
	Note: Route.make("/notes/:noteId", { params: { noteId: Schema.NumberFromString }, search: { from: Schema.optional(Schema.String) } }),
	Notebooks: Route.make("/notebooks"),
	SignIn: Route.make("/sign-in", { search: Returning }),
	SignUp: Route.make("/sign-up", { search: Returning }),
});
