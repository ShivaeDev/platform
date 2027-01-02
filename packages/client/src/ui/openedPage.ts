import { Effect } from "effect";
import { Command, Head, Router, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Arrived } from "#ui/Arrived.ts";
import { crashScreen } from "#ui/crashScreen.ts";
import { Here, type Place } from "#ui/Here.ts";
import { LoadAgain } from "#ui/LoadAgain.ts";
import { Look, type LookOfReads } from "#ui/look.ts";
import { missingOf } from "#ui/missingOf.ts";
import { NOT_OPENED } from "#ui/notOpened.ts";
import { Opening } from "#ui/Opening.ts";
import { arrives, asksMore, isAsking, PageTurn } from "#ui/PageTurn.ts";
import { type PageState, pageState } from "#ui/pageState.ts";
import { type AnyPages, PageShown, type ShownProps, shownPage } from "#ui/shownPage.ts";
import { UNSEEN } from "#ui/unseen.ts";
import { Waiting } from "#ui/Waiting.ts";
import { wholePage } from "#ui/wholePage.ts";
import { unloadedPage } from "#unexpectedFailure.ts";

const Message = UiSchema.TaggedEnum({ Asked: {}, Changed: {}, Loaded: {}, Moved: { from: PageShown }, Retried: {} });

// It yields, because Effect UI may run the first command of a component before what the component `reads` is connected.
const Ask = Command.make("Ask", {}, () => Effect.as(Effect.yieldNow, Message.Asked()));

export function openedPage(pages: AnyPages, missing: string, look: LookOfReads) {
	const { Page: ShownPage, Title } = shownPage(pages, look);
	const State = pageState(pages);
	const Unloaded = crashScreen(look, unloadedPage);
	function lost(props: ShownProps): ShownProps {
		return wholePage(pages[props.as])?.missing === undefined
			? { ...props, as: missing, page: `${missing} ${props.page}` }
			: { ...props, gone: true, page: `gone ${props.page}` };
	}
	function stood(props: ShownProps, state: PageState, { apart }: PageTurn) {
		return state === "unloaded" || state === "reloading" ? null : found(state, props, apart);
	}
	function found(state: PageState, props: ShownProps, apart: boolean) {
		if (state === "missing") {
			return lost(props);
		}
		return apart ? { ...props, page: `failed ${props.page}` } : props;
	}
	function mayStand({ as, href }: ShownProps, { opens, session }: Place) {
		return as === missing || opens(href, session);
	}
	return Html.component({
		message: Message,
		model: PageTurn,
		name: "OpenedPage",
		props: PageShown,
		reads: {
			here: Here,
			look: Look,
			state: { onChange: () => Message.Changed(), provider: State, select: (_: unknown, props: ShownProps) => props },
			title: { provider: Title, select: (_: unknown, props: ShownProps) => props },
		},
	}).make({
		head: ({ props, reads }) => (reads.state === "unloaded" || reads.state === "reloading" ? [Head.title(pages[props.as]?.title ?? NOT_OPENED)] : []),
		init: ($) => $.set({ apart: false, before: null, quiet: false, said: "nothing", typing: false, visit: 0, waiting: true }).run(Ask.make()),
		onPropsChange: (_, from) => Message.Moved({ from }),
		subscriptions: ({ model }) => [model.waiting && Router.unsettled],
		update: {
			Asked: ($) => {
				const { state } = $.reads;
				const waiting = state !== "read";
				const stands = $.model.before !== null;
				const { visit } = $.reads.here;
				const next = $.evolve({ quiet: visit === 0 && waiting && !stands, said: waiting && stands ? "opening" : "nothing", visit, waiting }).run(
					Opening.set(waiting && stands),
					Waiting.set(waiting),
					...(waiting ? [] : [Arrived.set($.props)]),
				);
				return state === "failed" || state === "missing" || state === "unloaded" ? next.run(State.refresh($.props)) : next;
			},
			Changed: ($) => {
				const { state } = $.reads;
				if (isAsking(state)) {
					const asking = asksMore($.model, state);
					return $.set(asking).run(Opening.set(asking.said === "opening"), Waiting.set(asking.waiting));
				}
				return $.set(arrives($.model, state, $.props)).run(Opening.set(false), Waiting.set(false), Arrived.set($.props));
			},
			Loaded: ($) => $.run(State.refresh($.props)),
			// What the last page had come to is still in `reads` here.
			Moved: ($, { from }) => {
				const { before, visit: last, waiting } = $.model;
				const { visit } = $.reads.here;
				const stands = waiting ? before : stood(from, $.reads.state, $.model);
				const typing = visit === last && stands?.page === $.props.page;
				return $.set({ apart: false, before: typing ? $.props : stands, quiet: false, said: "nothing", typing, visit, waiting: true }).run(
					Ask.make(),
				);
			},
			Retried: ($) => $.run(LoadAgain.make({ load: pages[$.props.as]?.load ?? Effect.void }).pipe(Command.map(() => Message.Loaded()))),
		},
		view: (h, { apart, before, said, waiting }) => {
			const { look: shown, state, title } = h.reads;
			function page() {
				if (waiting && isAsking(state)) {
					return before === null || !mayStand(before, h.reads.here) ? shown.loading(h) : ShownPage(h, { key: "page", props: before });
				}
				if (state === "unloaded" || state === "reloading") {
					const heading = pages[h.props.as]?.title ?? NOT_OPENED;
					const retrying = h.isRunning(LoadAgain) || state === "reloading";
					return Unloaded(h, { onEmit: { Retry: () => Message.Retried() }, props: { heading, retrying } });
				}
				return ShownPage(h, { key: "page", props: found(state, h.props, apart) });
			}
			const words = {
				failed: "That did not work. Try again.",
				nothing: "",
				opened: (state === "missing" && missingOf(wholePage(pages[h.props.as]), h.props.route)?.title) || title,
				opening: "Loading…",
			};
			return h.div.attr("style", "display:contents").children(page(), h.p.attrs({ "aria-live": "polite", style: UNSEEN }).children(words[said]));
		},
	});
}
