import { Effect, Layer, Option } from "effect";
import { Command, Head, type Route, Router, UiAtom, UiSchema, type View } from "effect/ui";
import { Html, HtmlHead } from "effect/ui/html";
import type { Auth } from "#Auth.ts";
import { appHead } from "#appHead.ts";
import { installedPage } from "#hostOrigin.ts";
import { crashLog } from "#ui/crashLog.ts";
import { decide, SIGN_UP, type Visitor } from "#ui/decide.ts";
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
import type { SessionAppOptions } from "#ui/SessionAppOptions.ts";
import type { AnyPages } from "#ui/shownPage.ts";
import { leaving, pageRegistry, refusedSession, visitorOf } from "#ui/visitor.ts";
import { visitorPages } from "#ui/visitorPages.ts";

export type Routes = Route.Union<Record<string, Route.Any>>;
export type AnyOptions = SessionAppOptions<AnyPages, View.Content<never>> & { readonly auth: Auth };

const Message = UiSchema.TaggedEnum({ Learned: {}, Moved: { place: Place }, Retried: {} });

function forVisitors(tag: string) {
	return `${tag} of visitors`;
}

const Learn = Command.make("Learn", {}, () => Effect.succeed(Message.Learned()));

export function shownApp(routes: Routes, missing: string, options: AnyOptions) {
	const {
		auth,
		client,
		device = Layer.empty,
		failure = defaultLook.failure,
		loading = defaultLook.loading,
		notices = {},
		onConnect,
		opening = openingWords,
		pages: named,
		parts = [],
		shell,
	} = options;
	const pages = {
		...named,
		...Object.fromEntries(Object.entries(named).flatMap(([tag, { visitors }]) => (visitors ? [[forVisitors(tag), visitors]] : []))),
	};
	const whoIsThere = visitorOf(auth);
	const visitor = UiAtom.share(whoIsThere, { name: "Visitor" });
	const ahead = pagesAhead(routes, named, whoIsThere);
	const Leaving = UiAtom.share(leaving, { name: "Leaving" });
	const Refused = UiAtom.share(refusedSession, { name: "RefusedSession" });
	const Check = UiAtom.share(auth.session.atom, { name: "SessionCheck" });
	const look = { failure, loading, words: notices.words ?? defaultLook.words };
	const ShownPage = openedPage(pages, missing, look);
	const Corner = noticeCorner(notices.view ?? noticeView, notices.place);
	const VisitorPage = visitorPages(ShownPage, Corner, client, look.words);
	const Person = personPages(
		ShownPage,
		{ auth, client, onConnect, parts },
		{ ahead: ahead.reads, Corner, isBare: (tag) => pages[tag]?.marketing === true, look, shell },
	);
	const signUp = Option.exists(routes.parse(SIGN_UP), ({ _tag }) => _tag !== missing);

	function pageAt({ route: { _tag: tag } }: typeof Place.Type, now: Visitor) {
		const as = now._tag !== "SignedIn" && forVisitors(tag) in pages && !installedPage() ? forVisitors(tag) : tag;
		return { as, audience: pages[as]?.audience ?? "anybody" };
	}

	const words = appHead();
	const App = Html.component({
		message: Message,
		model: Place,
		name: "App",
		props: Place,
		reads: { refused: Refused, visitor: { onChange: () => Message.Learned(), provider: visitor } },
	}).make({
		head: () => [
			...(words.title === undefined ? [] : [Head.title(words.title)]),
			...(words.description === undefined ? [] : [HtmlHead.meta({ content: words.description, name: "description" })]),
		],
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
			const { audience } = pageAt(place, now);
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
			const shown = pageAt(place, now);
			const decision = decide(shown.audience, now, url, signUp);
			if (decision._tag === "Go") {
				return h.div;
			}
			if (decision._tag === "Wait") {
				return opening(h, { failed: now._tag === "Unknown" && now.failed, retry: Message.Retried() });
			}
			const as = decision._tag === "Missing" ? missing : shown.as;
			const page = `${as} ${routes.printPath(route)}`;
			if (now._tag === "SignedIn") {
				const visitors = forVisitors(as);
				const meanwhile = visitors in pages && !installedPage() && VisitorPage(h, { props: { as: visitors, page: visitors, route } });
				return Person(h, { key: now.session.user.id, props: { as, page, route, session: now.session }, slots: { meanwhile } });
			}
			return VisitorPage(h, { props: { as, page, route } });
		},
	});
	// A component does not wait for a Layer of its own, and the app reads the page's registry in its first view.
	return {
		App,
		services: Layer.mergeAll(crashLog, GoTo.layer, Layer.provideMerge(forgetsPeople(whoIsThere), pageRegistry(device, look, { auth, client }))),
	};
}
