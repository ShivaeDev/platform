import { queryView } from "@shivaedev/client/ui/queryView.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { EmptyState } from "@shivaedev/kit/EmptyState.ts";
import { type BesideError, errorCard } from "#client/ui/errorCard.ts";
import type { ErrorsPage } from "#errors/Page.ts";

export function errorsScreen(errors: ContractClient<typeof ErrorsPage.contract>, besides: readonly BesideError[]) {
	const ErrorCard = errorCard(errors, besides);
	return queryView({
		name: "AdminErrors",
		queries: () => ({ rows: errors.list.query() }),
		view: (h, { rows }) =>
			rows.length === 0
				? EmptyState(h, "No errors.", { description: "When something in the app fails, it shows up here." })
				: h.ul
						.class("grid min-w-0 gap-4")
						.attr("aria-label", "Errors")
						.children(...rows.map((error) => ErrorCard(h, { key: error.id, props: { error } }))),
	});
}
