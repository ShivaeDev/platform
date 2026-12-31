import { Effect, Layer, Option } from "effect";
import { Command, type Route, Router, UiAtom, UiSchema, type View } from "effect/ui";
import { BrowserHost, Html } from "effect/ui/html";
import { crashLog } from "#ui/crashLog.ts";
import { decide, SIGN_UP } from "#ui/decide.ts";
import { forgetsPeople } from "#ui/forgetsPeople.ts";
import { GoTo } from "#ui/GoTo.ts";
import { defaultLook } from "#ui/look.ts";
import { noticeCorner } from "#ui/noticeCorner.ts";
import { noticeView } from "#ui/noticeView.ts";
import { openedPage } from "#ui/openedPage.ts";
import { openingWords } from "#ui/openingWords.ts";
import { Place, placeOf } from "#ui/Place.ts";
import { pagesAhead } from "#ui/pagesAhead.ts";
import { personPages } from "#ui/personPages.ts";
import type { PagesOf, SessionAppNeeds, SessionAppOptions } from "#ui/SessionAppOptions.ts";
import type { AnyPages } from "#ui/shownPage.ts";
import { leaving, pageRegistry, refusedSession, visitorOf } from "#ui/visitor.ts";
import { visitorPages } from "#ui/visitorPages.ts";

type Routes = Route.Union<Record<string, Route.Any>>;
type AnyOptions = SessionAppOptions<AnyPages, View.Content<never>>;

const Message = UiSchema.TaggedEnum({ Learned: {}, Moved: { place: Place }, Retried: {} });

const Learn = Command.make("Learn", {}, () => Effect.succeed(Message.Learned()));

function appOf(routes: Routes, missing: string, options: AnyOptions) {
	const {
		auth,
		client,
		device = Layer.empty,
		failure = defaultLook.failure,
		loading = defaultLook.loading,
		notices = {},
		onConnect,
		opening = openingWords,
		pages,
		parts = [],
		shell,
	} = options;
	const whoIsThere = visitorOf(auth);
	const visitor = UiAtom.share(whoIsThere, { name: "Visitor" });
	const ahead = pagesAhead(routes, pages, whoIsThere);
	const Leaving = UiAtom.share(leaving, { name: "Leaving" });
	const Refused = UiAtom.share(refusedSession, { name: "RefusedSession" });
	const Check = UiAtom.share(auth.session.atom, { name: "SessionCheck" });
	const look = { failure, loading, words: notices.words ?? defaultLook.words };
	const ShownPage = openedPage(pages, missing, look);
	const Corner = noticeCorner(notices.view ?? noticeView, notices.place);
	const VisitorPage = visitorPages(ShownPage, Corner, client, look.words);
	const Person = personPages(ShownPage, { auth, client, onConnect, parts }, { ahead: ahead.reads, Corner, look, shell });
	const signUp = Option.exists(routes.parse(SIGN_UP), ({ _tag }) => _tag !== missing);

	function audienceOf({ route }: typeof Place.Type) {
		return pages[route._tag]?.audience ?? "anybody";
	}

	const App = Html.component({
		message: Message,
		model: Place,
		name: "App",
		props: Place,
		reads: { refused: Refused, visitor: { onChange: () => Message.Learned(), provider: visitor } },
	}).make({
		init: ($) => $.set($.props).run(Learn.make()),
		subscriptions: ({ model }) => [
			ahead.declared,
			Router.subscription(routes, model.route, (_, location) => Message.Moved({ place: placeOf(location) })),
		],
		update: ($, message) => {
			if (message._tag === "Retried") {
				return $.run(Check.refresh());
			}
			const place = message._tag === "Moved" ? message.place : $.model;
			const { refused, visitor: now } = $.reads;
			const audience = audienceOf(place);
			const next = $.set(place);
			// Somebody who leaves the sign-in page for one of their own gives the session that the server refused another try.
			if (message._tag === "Moved" && refused !== undefined && audience !== "signedOut" && audience !== "anybody") {
				return next.run(Refused.set(undefined));
			}
			const decision = decide(audience, now, place.url, signUp);
			if (decision._tag === "Go") {
				return next.run(GoTo.make({ href: decision.href }));
			}
			return now._tag === "SignedIn" && !now.checking ? next.run(Leaving.set(false)) : next;
		},
		view: (h, place) => {
			const { visitor: now } = h.reads;
			const { route, url } = place;
			const decision = decide(audienceOf(place), now, url, signUp);
			if (decision._tag === "Go") {
				return h.div;
			}
			if (decision._tag === "Wait") {
				return opening(h, { failed: now._tag === "Unknown" && now.failed, retry: Message.Retried() });
			}
			const as = decision._tag === "Missing" ? missing : route._tag;
			const page = `${as} ${routes.printPath(route)}`;
			if (now._tag === "SignedIn") {
				return Person(h, { key: now.session.user.id, props: { as, page, route, session: now.session } });
			}
			return VisitorPage(h, { props: { as, page, route } });
		},
	});
	// A component does not wait for a Layer of its own, and the app reads the page's registry in its first view.
	return { App, services: Layer.mergeAll(crashLog, GoTo.layer, Layer.provideMerge(forgetsPeople(whoIsThere), pageRegistry(device, look))) };
}

export interface SessionApp<out R> {
	readonly mountIn: (container: Element) => Layer.Layer<never, never, R | Router.Services>;
	readonly routes: Route.AnyUnion;
}

export function sessionApp<
	TUnion extends { readonly Type: { readonly _tag: string } } & Route.AnyUnion,
	const TPages extends PagesOf<TUnion>,
	TShell extends View.Content<never, unknown> = View.Content<never>,
>(routes: TUnion, options: SessionAppOptions<TPages & PagesOf<TUnion>, TShell>): SessionApp<SessionAppNeeds<TPages, TShell>>;
export function sessionApp(routes: Routes, options: AnyOptions): SessionApp<never> {
	const { catchAll } = routes;
	if (catchAll === undefined) {
		return { mountIn: () => Layer.effectDiscard(Effect.die('The routes need one for "/*", which shows that there is no such page')), routes };
	}
	const { App, services } = appOf(routes, catchAll, options);
	const place = Effect.map(Router.Router, (router) => placeOf(router.location()));
	return { mountIn: (container) => Layer.provide(BrowserHost.mount(App, place, container), services), routes };
}
