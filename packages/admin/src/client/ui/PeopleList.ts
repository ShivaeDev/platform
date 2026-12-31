import { identity, Option } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";
import type { Html } from "effect/ui/html";
import { part } from "@shivaedev/client/ui/part.ts";
import type { UserCursor } from "@shivaedev/identity/users.ts";
import { EmptyState } from "@shivaedev/kit/EmptyState.ts";
import { Timestamp } from "@shivaedev/kit/Timestamp.ts";
import { Table } from "@shivaedev/table/Table.ts";
import { amountText } from "#client/amountText.ts";
import { nameTitle } from "#client/nameTitle.ts";
import { pager } from "#client/ui/pager.ts";
import type { ListedPerson } from "#users/List.ts";
import { UsersPage } from "#users/Page.ts";

function lastActiveOf({ usage }: ListedPerson) {
	return Option.getOrUndefined(usage)?.lastActiveAt;
}

function whoItIs<M>(h: Html.H<M>, { email, id, name, username }: ListedPerson) {
	const detail = h.small.class("text-muted-foreground block");
	return [
		h.a
			.class("font-medium underline-offset-4 hover:underline")
			.attr("href", `${UsersPage.path}/${encodeURIComponent(id)}`)
			.children(name),
		detail.children(email),
		username !== undefined && detail.children(h.span.class("sr-only").children("Username: "), username),
	] as const;
}

type Cursors = readonly (typeof UserCursor.Type)[];

// Whoever opens a person from the third page comes back to the third page.
const atTurned = Atom.keepAlive(Atom.make<Cursors>([]));
const Turned = UiAtom.share(atTurned, { name: "AdminPeopleTurned" });

// Everybody with an account, for an app that shows more on its page of people than the ready one does.
export const PeopleList = part("AdminPeople", {
	contract: UsersPage.contract,
	queries: ({ api, cursors }) => {
		const cursor = cursors?.at(-1);
		return { page: cursors === null ? null : api.list.query({ ...(cursor === undefined ? {} : { cursor }), limit: 20 }), turned: atTurned };
	},
	starts: ({ set, turned }, before) => before === undefined && set({ cursors: turned }),
	state: { cursors: identity<Cursors | null>(null) },
	view: (h, { cursors, page, refreshing, set }) => {
		if (cursors === null || page === null) {
			return null;
		}
		const { next, showsUsage, users: people } = page;
		function turn(to: Cursors) {
			return set({ cursors: to }, Turned.set(to));
		}
		return h.section
			.class("space-y-4")
			.attr("aria-label", "People")
			.children(
				Table(
					h,
					people,
					{
						empty: EmptyState(h, "No people yet.", { description: "Whoever signs up shows up here." }),
						label: "Everybody with an account",
						sorts: false,
					},
					(column) => [
						column.name("Person", (_, person) => whoItIs(h, person)),
						column.role("Role", nameTitle),
						column.createdAt("Joined", (at) => Timestamp(h, at)),
						showsUsage && column("Last active", lastActiveOf, (at) => Timestamp(h, at), { none: "Not in 90 days" }),
						showsUsage && column("Active days", ({ usage }) => Option.getOrUndefined(usage)?.activeDays ?? 0),
						showsUsage && column("Uses in 30 days", ({ usage }) => Option.getOrUndefined(usage)?.uses ?? 0, amountText),
					],
				),
				pager(h, {
					label: "More people",
					next: Option.getOrUndefined(Option.map(next, (after) => turn([...cursors, after]))),
					previous: cursors.length === 0 ? undefined : turn(cursors.slice(0, -1)),
					refreshing,
					things: " people",
				}),
			);
	},
});
