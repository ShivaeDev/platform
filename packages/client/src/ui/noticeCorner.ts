import { Effect, Record, Schema } from "effect";
import { Command, UiAtom, UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { ToasterRelay, type ToastItem, ToastProvider } from "effect/ui/kit";
import { GoTo } from "#ui/GoTo.ts";
import { Notices, openNotices } from "#ui/Notices.ts";
import type { NoticeParts, NoticeView } from "#ui/noticeView.ts";
import { Offered } from "#ui/offeredPage.ts";
import { SlowOpening } from "#ui/SlowOpening.ts";
import { Waiting } from "#ui/Waiting.ts";

const Message = UiSchema.TaggedEnum({ Dismissed: { id: Schema.String }, Pressed: { id: Schema.String } });
const UNSTYLED =
	"inset:auto 1rem calc(1rem + var(--safe-bar-bottom, env(safe-area-inset-bottom, 0px))) auto;max-width:calc(100vw - 2rem);margin:0;border:0;padding:0;background:none;overflow:visible";
const NOT_STRETCHED_BY_SAFARI = "height:auto";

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

type ToastParts = Parameters<NonNullable<Parameters<typeof ToastProvider>[1]["view"]>>[0];

// While its answer is on the way a button says so and keeps the focus, which one that is `disabled` would lose.
function partsOf(toasts: Pick<ToastParts, "action" | "close" | "description" | "root" | "title">, toast: ToastItem, pending: boolean): NoticeParts {
	return {
		action: (element) => toasts.action({ element, toast }).attr("aria-disabled", pending ? "true" : undefined),
		answer: (element) => toasts.description({ element, toast }),
		dismiss: (element) => toasts.close({ element, toast }),
		message: (element) => toasts.title({ element, toast }),
		root: (element) => toasts.root({ element, toast }),
	};
}

const Open = UiAtom.share(openNotices, { name: "OpenNotices" });

export type NoticeCorner = ReturnType<typeof noticeCorner>;

// The corner that tells what a command did or why it failed. Effect lists the newest notice first, and a screen reader reads them in the
// order in which they came.
export function noticeCorner(view: NoticeView, place: string | undefined) {
	return Html.component({
		message: Message,
		model: Schema.Null,
		name: "NoticeCorner",
		reads: { offered: Offered, open: Open, waiting: Waiting },
	}).make({
		init: () => null,
		update: {
			Dismissed: ($, { id }) => $.run(Open.set(Record.remove($.reads.open, id))),
			Pressed: ($, { id }) => {
				const button = $.reads.open[id]?.button;
				return typeof button === "object" && "href" in button
					? $.run(PressNotice.make({ id }), GoTo.make({ href: button.href }))
					: $.run(PressNotice.make({ id }));
			},
		},
		view: (h) => {
			const { offered, open, waiting } = h.reads;
			function buttonOf(id: string) {
				const button = open[id]?.button;
				return button === "newerPage" ? offered && { label: offered.action, pending: offered.taking } : button;
			}
			function notice(toast: ToastItem, parts: NoticeParts): View.Content<typeof Message.Type> {
				const { description: answer, id, title: message = "", type } = toast;
				const button = buttonOf(id);
				const action = button && { label: button.label, pending: "pending" in button && button.pending, press: Message.Pressed({ id }) };
				return view(h, { about: open[id]?.about, action, answer, id, kind: type === "failure" ? "failure" : "success", message, parts });
			}
			return ToastProvider(h, {
				onEmit: { Dismissed: ({ id }) => Message.Dismissed({ id }) },
				props: { swipeDirections: ["left", "right"] },
				view: (toasts) => {
					const corner = place === undefined ? h.div.attr("style", UNSTYLED) : h.div.class(place).attr("style", NOT_STRETCHED_BY_SAFARI);
					const notices = toasts.toasts.toReversed().map((toast) => {
						const button = buttonOf(toast.id);
						return notice(toast, partsOf(toasts, toast, button !== undefined && "pending" in button && button.pending));
					});
					return h.div(
						ToasterRelay(h, {}),
						SlowOpening(h, { props: { waiting } }),
						toasts.viewport(corner.attr("aria-label", "Notices")).children(notices),
					);
				},
			});
		},
	});
}
