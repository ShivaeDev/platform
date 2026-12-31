import { Schema } from "effect";
import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { UiSchema, type View } from "effect/ui";
import { Html } from "effect/ui/html";
import { sends } from "@shivaedev/client/ui/sends.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { readReason } from "#client/readReason.ts";
import { facts } from "#client/ui/facts.ts";
import { timestamp } from "#client/ui/timestamp.ts";
import type { ErrorsPage } from "#errors/Page.ts";
import { ErrorsRow } from "#errors/Row.ts";

// Shown inside each error on the Errors page, for an app that knows more about it.
export type BesideError = <M>(h: Html.H<M>, errorId: string) => View.Content<M, AtomRegistry.AtomRegistry>;

const Message = UiSchema.TaggedEnum({ Answered: {}, Pressed: {} });

function reasonBox<M>(h: Html.H<M>, reason: string) {
	const { cause, frames } = readReason(reason);
	return h.div.class("bg-background space-y-3 rounded-md border p-3 text-xs").children(
		h.pre.class("text-sm whitespace-pre-wrap").children(cause),
		frames.length > 0
			&& h.ul
				.class("space-y-1 font-mono")
				.attr("aria-label", "Where in the app")
				.children(...frames.map((frame) => h.li.key(frame).children(frame))),
		cause !== reason
			&& h.details(
				h.summary.class("text-muted-foreground min-h-9 cursor-pointer content-center").children("Everything"),
				h.pre.class("whitespace-pre-wrap").children(reason),
			),
	);
}

export function errorCard(errors: ContractClient<typeof ErrorsPage.contract>, beside: BesideError | undefined) {
	const repair = sends(errors.repaired, {
		onFailure: () => Message.Answered(),
		onSuccess: () => Message.Answered(),
		says: () => ({ message: "Removed. If it fails again, it is a new error." }),
	});
	return Html.component({
		message: Message,
		model: Schema.Struct({ removing: Schema.Boolean }),
		name: "AdminError",
		props: Schema.Struct({ error: Schema.toType(ErrorsRow) }),
	}).make({
		init: () => ({ removing: false }),
		update: {
			Answered: ($) => $.set({ removing: false }),
			Pressed: ($) => ($.model.removing ? $.model : $.set({ removing: true }).run(repair({ id: $.props.error.id }))),
		},
		view: (h, { removing }) => {
			const { firstAt, id, lastAt, place, reason, requestId, times, what } = h.props.error;
			const headline = place ?? what;
			return h.li.class("bg-card min-w-0 space-y-3 rounded-lg border p-4 wrap-anywhere").children(
				h.div.class("flex flex-wrap items-start justify-between gap-3").children(
					h.div
						.class("min-w-0")
						.children(
							h.p.class("font-medium").children(headline),
							place !== null && h.p.class("text-muted-foreground mt-0.5 text-sm").children(what),
						),
					Button(h, { variant: "outline" })
						.attrs({ "aria-disabled": removing ? "true" : undefined, "aria-label": `Repaired: ${headline}` })
						.on("click", Message.Pressed())
						.children("Repaired"),
				),
				facts(h, [
					["Happened", times === 1 ? "once" : `${times} times`],
					["First", timestamp(h, firstAt)],
					["Last", timestamp(h, lastAt)],
				]),
				reasonBox(h, reason),
				requestId !== null && h.p.class("text-muted-foreground text-xs").children(`Request ${requestId}`),
				beside?.(h, id),
			);
		},
	});
}
