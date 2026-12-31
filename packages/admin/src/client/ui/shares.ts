import type { Html } from "effect/ui/html";
import { amountText } from "#client/amountText.ts";
import { operationName } from "#client/operationName.ts";
import { quiet } from "#client/ui/quiet.ts";

interface Share {
	readonly name: string;
	readonly share: number;
	readonly words: string;
}

export function shares<M>(h: Html.H<M>, rows: readonly Share[]) {
	return h.ul
		.class("space-y-3")
		.children(
			...rows.map(({ name, share, words }) =>
				h.li
					.key(name)
					.children(
						h.p
							.class("flex items-baseline justify-between gap-4 text-sm")
							.children(h.span.class("min-w-0 wrap-anywhere").children(name), h.span.class("tabular-nums").children(words)),
						h.div
							.class("bg-muted mt-1.5 h-1.5 overflow-hidden rounded-full")
							.children(h.div.class("bg-primary/75 h-full rounded-full").style({ width: `${share * 100}%` })),
					),
			),
		);
}

export function operationShares<M>(h: Html.H<M>, operations: readonly { readonly amount: number; readonly name: string }[], empty: string) {
	const most = Math.max(1, ...operations.map(({ amount }) => amount));
	return operations.length === 0
		? quiet(h, empty)
		: shares(
				h,
				operations.map(({ amount, name }) => ({
					name: operationName(name),
					share: amount / most,
					words: amount === 0 ? "never" : amountText(amount),
				})),
			);
}
