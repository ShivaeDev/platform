import { Schema } from "effect";
import { Route } from "effect/ui";

export const Returning = { returnTo: Schema.optional(Schema.String) };

export const NotesRoute = Route.union({
	About: Route.make("/about"),
	Account: Route.make("/account"),
	Client: Route.make("/clients/:name", { params: { name: Schema.String } }),
	Diary: Route.make("/diary"),
	Everything: Route.make("/everything"),
	Figures: Route.make("/about/figures"),
	Find: Route.make("/find", { search: { text: Schema.optional(Schema.String) } }),
	Help: Route.make("/help"),
	List: Route.make("/", { search: { from: Schema.optional(Schema.String) } }),
	Missing: Route.make("/*"),
	Note: Route.make("/notes/:noteId", { params: { noteId: Schema.NumberFromString }, search: { from: Schema.optional(Schema.String) } }),
	Notebooks: Route.make("/notebooks"),
	SignIn: Route.make("/sign-in", { search: Returning }),
	SignUp: Route.make("/sign-up", { search: Returning }),
	VisitorsHelp: Route.make("/help"),
	Welcome: Route.make("/", { search: { from: Schema.optional(Schema.String) } }),
});
