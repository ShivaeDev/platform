import type { Html } from "effect/ui/html";
import { part } from "@shivaedev/client/ui/part.ts";
import { Timestamp } from "@shivaedev/kit/Timestamp.ts";
import { quiet } from "#client/ui/quiet.ts";
import { ErrorsPage } from "#errors/Page.ts";
import type { ErrorsRow } from "#errors/Row.ts";

function latestError<M>(h: Html.H<M>, { id, lastAt, place, what }: ErrorsRow) {
	return h.li
		.key(id)
		.class("min-w-0")
		.children(
			h.p.class("font-medium wrap-anywhere").children(place ?? what),
			h.p.class("text-muted-foreground wrap-anywhere").children(place !== null && `${what}, `, Timestamp(h, lastAt)),
		);
}

export const LatestErrors = part("AdminLatestErrors", {
	contract: ErrorsPage.contract,
	queries: ({ api }) => ({ rows: api.list.query() }),
	view: (h, { rows }) =>
		rows.length === 0 ? quiet(h, "Nothing failed.") : h.ul.class("space-y-3 text-sm").children(...rows.slice(0, 4).map((row) => latestError(h, row))),
});
