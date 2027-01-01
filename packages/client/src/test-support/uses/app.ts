import { Schema } from "effect";
import { Route, Router } from "effect/ui";
import { AddFilmPage } from "#test/uses/AddFilmPage.ts";
import { AddingPage } from "#test/uses/AddingPage.ts";
import { AttemptsPage } from "#test/uses/AttemptsPage.ts";
import { BodyPage, ClientsPage } from "#test/uses/bodyPhotos.ts";
import { CatalogPage } from "#test/uses/CatalogPage.ts";
import { ChangesPage } from "#test/uses/ChangesPage.ts";
import { ChatsPage } from "#test/uses/ChatsPage.ts";
import { CoachedPage } from "#test/uses/CoachedPage.ts";
import { CopyDayPage } from "#test/uses/CopyDayPage.ts";
import { DictationPage } from "#test/uses/DictationPage.ts";
import { EditorPage } from "#test/uses/EditorPage.ts";
import { EntryPage } from "#test/uses/EntryPage.ts";
import { EveningPage } from "#test/uses/EveningPage.ts";
import { FaultPage } from "#test/uses/FaultPage.ts";
import { FeedPage } from "#test/uses/FeedPage.ts";
import { FrontPage, SpacesPage } from "#test/uses/FrontPage.ts";
import { HelloPage } from "#test/uses/HelloPage.ts";
import { MatchArrivals } from "#test/uses/MatchArrivals.ts";
import { MessagesPage } from "#test/uses/MessagesPage.ts";
import { NamesPage } from "#test/uses/NamesPage.ts";
import { DayPage, NewDayPage } from "#test/uses/newDays.ts";
import { RemindersPage } from "#test/uses/RemindersPage.ts";
import { RepositoriesPage } from "#test/uses/RepositoriesPage.ts";
import { RoundsPage } from "#test/uses/RoundsPage.ts";
import { ShoppingPage } from "#test/uses/ShoppingPage.ts";
import { SimulationPage } from "#test/uses/SimulationPage.ts";
import { SoundPage } from "#test/uses/SoundPage.ts";
import { SwipePage } from "#test/uses/SwipePage.ts";
import { Taps } from "#test/uses/Taps.ts";
import { TestersPage } from "#test/uses/TestersPage.ts";
import { TonightPage } from "#test/uses/TonightPage.ts";
import { TownPage } from "#test/uses/TownPage.ts";
import { TrendsPage } from "#test/uses/TrendsPage.ts";
import { VoicePage } from "#test/uses/VoicePage.ts";
import { WaterPage } from "#test/uses/WaterPage.ts";
import { WorkoutPage } from "#test/uses/WorkoutPage.ts";
import { connect } from "#ui/connect.ts";
import { page } from "#ui/page.ts";
import { sessionApp } from "#ui/sessionApp.ts";
import type { VisitorAuth } from "#ui/visitor.ts";

export const UsesRoute = Router.navigable(
	Route.union({
		AddFilmPage: Route.make("/add"),
		AddingPage: Route.make("/adding"),
		AttemptsPage: Route.make("/attempts/:which", { params: { which: Schema.String } }),
		BodyPage: Route.make("/body"),
		CatalogPage: Route.make("/catalog"),
		ChangesetsPage: Route.make("/changesets"),
		ChangesPage: Route.make("/changes"),
		ChatsPage: Route.make("/chats"),
		ClientsPage: Route.make("/clients"),
		CoachedPage: Route.make("/coached"),
		CopyDayPage: Route.make("/copy-day"),
		DayPage: Route.make("/days/:id", { params: { id: Schema.String }, search: { new: Schema.optional(Schema.String) } }),
		DictationPage: Route.make("/dictation"),
		EditorPage: Route.make("/editor/:slug", { params: { slug: Schema.String } }),
		EntryPage: Route.make("/content/:slug", { params: { slug: Schema.String } }),
		EveningPage: Route.make("/evening"),
		FaultPage: Route.make("/fault/:which", { params: { which: Schema.String } }),
		FeedPage: Route.make("/feed"),
		FrontPage: Route.make("/front", { search: { match: Schema.optional(Schema.String) } }),
		HelloPage: Route.make("/hello"),
		HomePage: Route.make("/"),
		MessagesPage: Route.make("/messages"),
		MissingPage: Route.make("/*"),
		NamesPage: Route.make("/names"),
		NewDayPage: Route.make("/new-day"),
		RemindersPage: Route.make("/reminders"),
		RepositoriesPage: Route.make("/repositories"),
		RoundsPage: Route.make("/rounds"),
		ShoppingPage: Route.make("/shopping"),
		SignInPage: Route.make("/sign-in"),
		SimulationPage: Route.make("/simulation"),
		SoundPage: Route.make("/sound"),
		SpacesPage: Route.make("/spaces"),
		SwipePage: Route.make("/swipe"),
		TestersPage: Route.make("/testers"),
		TonightPage: Route.make("/tonight"),
		TownPage: Route.make("/town"),
		TrendsPage: Route.make("/trends"),
		VoicePage: Route.make("/voice"),
		WaterPage: Route.make("/water"),
		WorkoutPage: Route.make("/workout"),
	}),
);

function plain<const P extends `/${string}`>(path: P, title: string, who: "anybody" | "signedIn" | "signedOut") {
	return page(path, { title, view: (h) => h.main(h.h1(title)), who });
}

export function usesApp(auth: VisitorAuth) {
	return sessionApp(UsesRoute, {
		auth,
		client: connect({}).client,
		pages: {
			AddFilmPage,
			AddingPage,
			AttemptsPage,
			BodyPage,
			CatalogPage,
			ChangesetsPage: plain("/changesets", "Changesets", "signedIn"),
			ChangesPage,
			ChatsPage,
			ClientsPage,
			CoachedPage,
			CopyDayPage,
			DayPage,
			DictationPage,
			EditorPage,
			EntryPage,
			EveningPage,
			FaultPage,
			FeedPage,
			FrontPage,
			HelloPage,
			HomePage: plain("/", "Home", "signedIn"),
			MessagesPage,
			MissingPage: plain("/*", "Not found", "anybody"),
			NamesPage,
			NewDayPage,
			RemindersPage,
			RepositoriesPage,
			RoundsPage,
			ShoppingPage,
			SignInPage: plain("/sign-in", "Sign in", "signedOut"),
			SimulationPage,
			SoundPage,
			SpacesPage,
			SwipePage,
			TestersPage,
			TonightPage,
			TownPage,
			TrendsPage,
			VoicePage,
			WaterPage,
			WorkoutPage,
		},
		shell: (h, shown) => h.div(h.a.attr("href", "/front").children("Elsewhere"), MatchArrivals(h, { listId: "films" }), Taps(h, {}), shown),
	});
}
