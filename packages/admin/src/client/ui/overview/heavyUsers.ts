import type { Html } from "effect/ui/html";
import { amountText } from "#client/amountText.ts";
import { Permitted } from "#client/ui/Permitted.ts";
import { quiet } from "#client/ui/quiet.ts";
import { ReadUsers } from "#permissions.ts";
import type { Overview } from "#usage/schemas.ts";
import { UsersPage } from "#users/Page.ts";

// Leads to the person for whoever may see them. One person can stand in several lists of a page.
function personName<M>(h: Html.H<M>, list: string, { id, name }: Overview["users"][number]) {
	const link = h.a
		.class("min-w-0 wrap-anywhere underline-offset-4 hover:underline")
		.attr("href", `${UsersPage.path}/${encodeURIComponent(id)}`)
		.children(name);
	const otherwise = h.span.class("min-w-0 wrap-anywhere").children(name);
	return Permitted(h, { key: `${list} ${id}`, props: { permission: ReadUsers }, slots: { otherwise, part: link } });
}

export function heavyUsers<M>(h: Html.H<M>, list: string, people: Overview["users"]) {
	return people.length === 0
		? quiet(h, "Nobody yet.")
		: h.ol.class("space-y-1 text-sm").children(
				...people.map((person) =>
					h.li
						.key(person.id)
						.class("flex min-h-8 items-center justify-between gap-4")
						.children(personName(h, list, person), h.span.class("tabular-nums").children(amountText(person.amount))),
				),
			);
}
