import { Schema } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { part } from "@shivaedev/client/ui/part.ts";
import { EmptyState } from "@shivaedev/kit/EmptyState.ts";
import { type BesideError, errorCard } from "#client/ui/errorCard.ts";
import { ErrorsPage } from "#errors/Page.ts";

const Beside = Schema.declare((value): value is BesideError => typeof value === "function");

const Errors = part("AdminErrors", {
	contract: ErrorsPage.contract,
	props: { beside: Schema.UndefinedOr(Beside) },
	queries: ({ api }) => ({ rows: api.list.query() }),
	view: (h, { api, beside, rows }) =>
		rows.length === 0
			? EmptyState(h, "No errors.", { description: "When something in the app fails, it shows up here." })
			: h.ul
					.class("grid min-w-0 gap-4")
					.attr("aria-label", "Errors")
					.children(rows.map((error) => errorCard(h, api, { beside, error }))),
});
type NeedsOfErrors = View.Requirements<ReturnType<typeof Errors<never>>>;

const isBeside = Schema.is(Beside);

// Everything that failed, for an app that says more beside each error than the ready page does.
export function ErrorList<M, R = never>(h: Html.H<M>, options?: { readonly beside?: BesideError<R> }): View.Content<M, NeedsOfErrors | R>;
export function ErrorList<M>(h: Html.H<M>, { beside }: { readonly beside?: unknown } = {}): View.Content<M, unknown> {
	return Errors(h, { beside: isBeside(beside) ? beside : undefined });
}
