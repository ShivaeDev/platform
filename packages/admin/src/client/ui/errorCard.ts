import type * as AtomRegistry from "effect/reactivity/AtomRegistry";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Facts } from "@shivaedev/kit/Facts.ts";
import { Timestamp } from "@shivaedev/kit/Timestamp.ts";
import { readReason } from "#client/readReason.ts";
import type { ErrorsPage } from "#errors/Page.ts";
import type { ErrorsRow } from "#errors/Row.ts";

// A part of the app's own that stands inside each error, for an app that knows more about it.
export type BesideError<R = never> = <M>(
	h: Html.H<M>,
	placed: { readonly errorId: string; readonly key: string },
) => View.Content<M, AtomRegistry.AtomRegistry | R>;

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

interface Listed<R> {
	readonly beside: BesideError<R> | undefined;
	readonly error: ErrorsRow;
}

export function errorCard<M, R>(h: Html.H<M>, api: ContractClient<typeof ErrorsPage.contract>, { beside, error }: Listed<R>) {
	const { firstAt, id, lastAt, place, reason, requestId, times, what } = error;
	const headline = place ?? what;
	return h.li
		.key(id)
		.class("bg-card min-w-0 space-y-3 rounded-lg border p-4 wrap-anywhere")
		.children(
			h.div.class("flex flex-wrap items-start justify-between gap-3").children(
				h.div
					.class("min-w-0 flex-1 basis-40")
					.children(h.p.class("font-medium").children(headline), place !== null && h.p.class("text-muted-foreground mt-0.5 text-sm").children(what)),
				Button(h, "Repaired", {
					runs: send(api.repaired, { id }, { says: "Removed. If it fails again, it is a new error." }),
					variant: "outline",
				}).attr("aria-label", `Repaired: ${headline}`),
			),
			Facts(h, [
				["Happened", times === 1 ? "once" : `${times} times`],
				["First", Timestamp(h, firstAt)],
				["Last", Timestamp(h, lastAt)],
			]),
			reasonBox(h, reason),
			requestId !== null && h.p.class("text-muted-foreground text-xs").children(`Request ${requestId}`),
			beside?.(h, { errorId: id, key: id }),
		);
}
