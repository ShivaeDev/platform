import { Effect, Schema } from "effect";
import { Command, Router, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Look, type LookOfReads } from "#ui/look.ts";
import { Opening } from "#ui/Opening.ts";
import { pageState } from "#ui/pageState.ts";
import { type AnyPages, PageShown, type ShownProps, shownPage } from "#ui/shownPage.ts";

const Message = UiSchema.TaggedEnum({ Asked: {}, Changed: {}, Moved: { from: PageShown } });

const Ask = Command.make("Ask", {}, () => Effect.succeed(Message.Asked()));

// Opens a page once its queries have answered, and keeps the one before it until then. The router holds the focus, the scroll and what a
// screen reader says for as long.
export function openedPage(pages: AnyPages, missing: string, look: LookOfReads) {
	const ShownPage = shownPage(pages, look);
	const State = pageState(pages);
	return Html.component({
		message: Message,
		model: Schema.Struct({ before: Schema.NullOr(PageShown), waiting: Schema.Boolean }),
		name: "OpenedPage",
		props: PageShown,
		reads: { look: Look, state: { onChange: () => Message.Changed(), provider: State, select: (_: unknown, props: ShownProps) => props } },
	}).make({
		init: ($) => $.set({ before: null, waiting: true }).run(Ask.make()),
		onPropsChange: (_, from) => Message.Moved({ from }),
		subscriptions: ({ model }) => [model.waiting && Router.unsettled],
		update: {
			// The browser may still hold how these queries failed when somebody was here a moment ago, so a page that opens asks once more.
			Asked: ($) => {
				const { state } = $.reads;
				const next = $.evolve({ waiting: state !== "read" }).run(Opening.set(state !== "read"));
				return state === "failed" || state === "missing" ? next.run(State.refresh($.props)) : next;
			},
			Changed: ($) => {
				const { state } = $.reads;
				const waiting = state === "reading" || (state === "rereading" && $.model.waiting);
				return $.evolve({ waiting }).run(Opening.set(waiting));
			},
			Moved: ($, { from }) => $.set({ before: $.model.waiting ? $.model.before : from, waiting: true }).run(Ask.make()),
		},
		view: (h, { before, waiting }) => {
			const { look: shown, state } = h.reads;
			if (state === "reading" || (state === "rereading" && waiting)) {
				return before === null ? shown.loading(h) : ShownPage(h, { key: "page", props: before });
			}
			const props = state === "missing" ? { ...h.props, as: missing, page: `${missing} ${h.props.page}` } : h.props;
			return ShownPage(h, { key: "page", props });
		},
	});
}
