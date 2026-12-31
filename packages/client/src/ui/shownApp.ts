import { Effect, Layer, Option, Schema } from "effect";
import { Command, Router, UiAtom, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import type { Auth } from "#Auth.ts";
import { lostFocus } from "#adapters/lostFocus.ts";
import { appHead } from "#appHead.ts";
import type { AppPart } from "#ui/AppPart.ts";
import { Behind } from "#ui/Behind.ts";
import { crashLog } from "#ui/crashLog.ts";
import { decide, SIGN_UP } from "#ui/decide.ts";
import { forgetsPeople } from "#ui/forgetsPeople.ts";
import { GoBack } from "#ui/GoBack.ts";
import { GoTo } from "#ui/GoTo.ts";
import { headOf } from "#ui/headOf.ts";
import { defaultLook } from "#ui/look.ts";
import { noticeCorner } from "#ui/noticeCorner.ts";
import { noticeView } from "#ui/noticeView.ts";
import { openedPage } from "#ui/openedPage.ts";
import { openingWords } from "#ui/openingWords.ts";
import { arrivedAt, Place, placeOf } from "#ui/Place.ts";
import { pagesAhead } from "#ui/pagesAhead.ts";
import { pagesFor } from "#ui/pagesFor.ts";
import { personPages } from "#ui/personPages.ts";
import { placesOf } from "#ui/placesOf.ts";
import { RecordPage } from "#ui/RecordPage.ts";
import type { Routes } from "#ui/resolvable.ts";
import type { SessionAppOptions } from "#ui/SessionAppOptions.ts";
import type { AnyPages } from "#ui/shownPage.ts";
import { leaving, pageRegistry, refusedSession, visitorOf } from "#ui/visitor.ts";
import { visitorPages } from "#ui/visitorPages.ts";
import { withParts } from "#ui/withParts.ts";

// What the parts need of the app is there: the types of `sessionApp` checked it.
export type AnyOptions = Omit<SessionAppOptions<AnyPages, View.Content<never>>, "parts"> & {
	readonly auth: Auth;
	readonly parts?: readonly AppPart[];
	readonly takesOver?: boolean;
};

const Message = UiSchema.TaggedEnum({ Learned: {}, Moved: { inPlace: Schema.Boolean, place: Place }, Retried: {} });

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
		opening: ownOpening,
		pages: named,
		parts = [],
		shell,
		takesOver = true,
	} = options;
	const { meanwhile: visitorsMeanwhile, pageAt, pages } = pagesFor(named, takesOver);
	const { isForVisitors, places } = placesOf(routes, named, missing);
	const whoIsThere = visitorOf(auth);
	const visitor = UiAtom.share(whoIsThere, { name: "Visitor" });
	const ahead = pagesAhead(routes, named, whoIsThere);
	const Leaving = UiAtom.share(leaving, { name: "Leaving" });
	const Refused = UiAtom.share(refusedSession, { name: "RefusedSession" });
	const Check = UiAtom.share(auth.session.atom, { name: "SessionCheck" });
	const look = { failure: withParts(failure, parts), loading, words: notices.words ?? defaultLook.words };
	const opening = ownOpening ?? openingWords(look);
	const ShownPage = openedPage(pages, missing, look);
	const Corner = noticeCorner(notices.view ?? noticeView, notices.place);
	const VisitorPage = visitorPages(ShownPage, Corner, client, look.words, places);
	const Person = personPages(
		ShownPage,
		{ auth, client, onConnect, parts },
		{ ahead: ahead.reads, Corner, isBare: (tag) => pages[tag]?.prerendered === true, look, places, shell },
	);
	const signUp = Option.exists(routes.parse(SIGN_UP), ({ _tag }) => _tag !== missing);

	function records(moved: boolean, { route }: typeof Place.Type) {
		return moved ? [Command.asNoop(RecordPage.make({ pattern: routes.routes[route._tag]?.path ?? "/*" }))] : [];
	}
	const own = appHead();
	const App = Html.component({
		message: Message,
		model: Place,
		name: "App",
		props: Place,
		reads: { refused: Refused, visitor: { onChange: () => Message.Learned(), provider: visitor } },
	}).make({
		head: ({ model, reads }) => {
			const isFinished = pages[pageAt(model.route._tag, reads.visitor).as]?.prerendered === true;
			return headOf(own, isFinished);
		},
		init: ($) => $.set($.props).run(...records(true, $.props), Learn.make()),
		subscriptions: ({ model }) => [
			ahead.declared,
			Router.subscription(routes, model.route, (_, location) => Message.Moved({ inPlace: location.action === "replace", place: placeOf(location) })),
		],
		update: ($, message) => {
			if (message._tag === "Retried") {
				return $.run(Check.refresh());
			}
			const place = message._tag === "Moved" ? arrivedAt(routes, $.model, message) : $.model;
			const { refused, visitor: now } = $.reads;
			const { audience } = pageAt(place.route._tag, now);
			const next = $.set(place).run(...records(message._tag === "Moved", place));
			if (message._tag === "Moved" && refused !== undefined && audience !== "signedOut" && audience !== "anybody") {
				return next.run(Refused.set(undefined));
			}
			const decision = decide(audience, now, place.url, signUp);
			if (decision._tag === "Go") {
				// What stands there stays until the address it leads to is there, or the shell and what somebody typed would be gone for a moment.
				return (message._tag === "Moved" ? $ : next).run(GoTo.make({ href: decision.href, instead: true }));
			}
			return now._tag === "SignedIn" && !now.checking ? next.run(Leaving.set(false)) : next;
		},
		view: (h, place) => {
			const { visitor: now } = h.reads;
			const { url, visit } = place;
			const shown = pageAt(place.route._tag, now);
			const route = { ...place.route, _tag: pages[shown.as]?.tag ?? place.route._tag };
			const decision = decide(shown.audience, now, url, signUp);
			if (decision._tag === "Go") {
				return h.div;
			}
			if (decision._tag === "Wait") {
				return opening(h, { failed: now._tag === "Unknown" && now.failed, retry: Message.Retried() });
			}
			const as = decision._tag === "Missing" ? missing : shown.as;
			const path = routes.printPath(route);
			const page = `${as} ${path}`;
			const href = routes.print(route);
			if (now._tag === "SignedIn") {
				const visitors = visitorsMeanwhile(as);
				const meanwhile = visitors !== undefined && VisitorPage(h, { props: { as: visitors, href, page: visitors, path, route, visit } });
				return Person(h, { key: now.session.user.id, props: { as, href, page, path, route, session: now.session, visit }, slots: { meanwhile } });
			}
			return VisitorPage(h, { props: { as, href, page, path, route, visit } });
		},
	});
	return {
		App,
		services: Layer.mergeAll(
			crashLog,
			lostFocus,
			Layer.provide(Layer.merge(GoBack.for(isForVisitors), GoTo.layer), Behind.layer),
			Layer.provideMerge(forgetsPeople(whoIsThere), pageRegistry(device, look, { auth, client })),
		),
	};
}
