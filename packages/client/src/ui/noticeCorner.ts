import { Effect, Record, Schema } from "effect";
import { Command, UiAtom, UiSchema } from "effect/ui";
import { Html, HtmlSubscription } from "effect/ui/html";
import { ToasterRelay, ToastProvider } from "effect/ui/kit";
import { Button } from "@shivaedev/kit/Button.ts";
import { GoTo } from "#ui/GoTo.ts";
import { Notices, openNotices } from "#ui/Notices.ts";
import { Offered } from "#ui/offeredPage.ts";
import { SlowOpening } from "#ui/SlowOpening.ts";
import { Waiting } from "#ui/Waiting.ts";

const Message = UiSchema.TaggedEnum({ Dismissed: { id: Schema.String }, FoundMouse: { mouse: Schema.Boolean }, Pressed: { id: Schema.String } });

export class PressNotice extends Command.Service<PressNotice>()("PressNotice", { args: { id: Schema.String } }) {
	static readonly layer = this.toLayer(
		Effect.map(
			Notices,
			({ press }) =>
				({ id }) =>
					press(id),
		),
	);
}

const Open = UiAtom.share(openNotices, { name: "OpenNotices" });

export const NoticeCorner = Html.component({
	message: Message,
	model: Schema.Struct({ mouse: Schema.Boolean }),
	name: "NoticeCorner",
	reads: { offered: Offered, open: Open, waiting: Waiting },
}).make({
	init: () => ({ mouse: false }),
	// A mouse that drags over a notice selects its words, so that somebody can copy why something failed.
	subscriptions: () => [HtmlSubscription.onMediaQuery("(pointer: fine)", (mouse) => Message.FoundMouse({ mouse }))],
	update: {
		Dismissed: ($, { id }) => $.run(Open.set(Record.remove($.reads.open, id))),
		FoundMouse: (_, { mouse }) => ({ mouse }),
		Pressed: ($, { id }) => {
			const button = $.reads.open[id]?.button;
			return typeof button === "object" && "href" in button
				? $.run(PressNotice.make({ id }), GoTo.make({ href: button.href }))
				: $.run(PressNotice.make({ id }));
		},
	},
	view: (h, { mouse }) => {
		const { offered, open, waiting } = h.reads;
		function buttonOf(id: string) {
			const button = open[id]?.button;
			return button === "newerPage" ? offered && { label: offered.action, pending: offered.taking } : button;
		}
		return ToastProvider(h, {
			onEmit: { Dismissed: ({ id }) => Message.Dismissed({ id }) },
			// Past its own limit of 3, Effect leaves the oldest on the screen with dead buttons, and one of them may be an Undo.
			props: { limit: Number.POSITIVE_INFINITY, swipeDirections: mouse ? [] : ["left", "right"] },
			view: ({ action, close, description, expanded, root, title, toasts, viewport }) => {
				const notices = toasts.toReversed().map((toast) => {
					const button = buttonOf(toast.id);
					const isPending = button !== undefined && "pending" in button && button.pending;
					const runs = !expanded && toast.timeout;
					const card = h.div.class("kit-notice").attr("style", runs ? `--kit-notice-stays:${runs}ms` : undefined);
					return root({ element: card, toast }).children(
						h.div
							.class("kit-notice-words")
							.children(
								title({ element: h.p, toast }).children(toast.title ?? ""),
								toast.description !== undefined && description({ element: h.p, toast }).children(toast.description),
							),
						h.div.class("kit-notice-actions").children(
							button !== undefined
								&& action({ element: Button(h, button.label, { size: "sm", variant: "outline" }), toast })
									.attr("aria-disabled", isPending ? "true" : undefined)
									.on("click", Message.Pressed({ id: toast.id })),
							close({ element: Button(h, "Dismiss", { size: "sm", variant: "ghost" }).key("dismiss"), toast }),
						),
					);
				});
				return h.div(
					ToasterRelay(h, {}),
					SlowOpening(h, { props: { waiting } }),
					viewport(h.div.class("kit-notices").attr("aria-label", "Notices")).children(notices),
				);
			},
		});
	},
});
