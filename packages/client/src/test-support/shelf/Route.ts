import { Schema } from "effect";
import { Route, Router } from "effect/ui";

export const Words = Schema.optional(Schema.String);
export type Words = typeof Words.Type;
export const Returning = { returnTo: Words };
const Found = { search: { filter: Words } };

interface Where {
	readonly _tag: string;
}

export const ShelfRoute = Router.navigable(
	Route.union(
		{
			AboutPage: Route.make("/about"),
			BookPage: Route.make("/books/:name", { params: { name: Schema.String } }),
			BooksPage: Route.make("/books", { search: { open: Words } }),
			CrashingFramePage: Route.make("/crashes/frame"),
			CrashingLinkPage: Route.make("/crashes/link"),
			CrashingQueriesPage: Route.make("/crashes/queries"),
			CrashingTitlePage: Route.make("/crashes/title"),
			DayPage: Route.make("/days/:day", { params: { day: Schema.DateFromString } }),
			DeskPage: Route.make("/desk"),
			FilePage: Route.make("/files/*"),
			GuestbookPage: Route.make("/guestbook"),
			HomePage: Route.make("/", Found),
			JoinPage: Route.make("/join/:code", { params: { code: Schema.String } }),
			LatePage: Route.make("/late"),
			LoansPage: Route.make("/loans"),
			MemoPage: Route.make("/memo"),
			MissingPage: Route.make("/*"),
			NewBookPage: Route.make("/books/new"),
			ReadersPage: Route.make("/shelves/:shelf/readers", { params: { shelf: Schema.String } }),
			SearchPage: Route.make("/search", { search: { q: Words } }),
			ShelfPage: Route.make("/shelves/:shelf", { params: { shelf: Schema.String } }),
			SignInPage: Route.make("/sign-in", { search: Returning }),
			SignUpPage: Route.make("/sign-up", { search: Returning }),
			WelcomePage: Route.make("/", Found),
		},
		Route.redirect("/book/:name", ({ name }): Where => ShelfRoute.BookPage({ params: { name } })),
		Route.redirect("/day/:day", ({ day }): Where => ShelfRoute.DayPage({ params: { day: new Date(day) } })),
	),
);
