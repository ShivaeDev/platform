import type { Html } from "effect/ui/html";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { quiet } from "#client/ui/quiet.ts";
import { timestamp } from "#client/ui/timestamp.ts";
import type { ErrorsPage } from "#errors/Page.ts";
import type { ErrorsRow } from "#errors/Row.ts";

function latestError<M>(h: Html.H<M>, { id, lastAt, place, what }: ErrorsRow) {
	return h.li
		.key(id)
		.class("min-w-0")
		.children(
			h.p.class("font-medium wrap-anywhere").children(place ?? what),
			h.p.class("text-muted-foreground wrap-anywhere").children(place !== null && `${what}, `, timestamp(h, lastAt)),
		);
}

export function latestErrors(errors: ContractClient<typeof ErrorsPage.contract>) {
	return queryView({
		name: "AdminLatestErrors",
		queries: () => ({ rows: errors.list.query() }),
		view: (h, { rows }) =>
			rows.length === 0
				? quiet(h, "Nothing failed.")
				: h.ul.class("space-y-3 text-sm").children(...rows.slice(0, 4).map((row) => latestError(h, row))),
	});
}
