import { Option, Schema } from "effect";
import { UiSchema } from "effect/ui";
import type { Html } from "effect/ui/html";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import type { UserCursor } from "@shivaedev/identity/users.ts";
import { EmptyState } from "@shivaedev/kit/EmptyState.ts";
import { Table } from "@shivaedev/table/Table.ts";
import { amountText } from "#client/amountText.ts";
import { pager } from "#client/ui/pager.ts";
import { timestamp } from "#client/ui/timestamp.ts";
import type { ListedPerson } from "#users/List.ts";
import { UsersPage } from "#users/Page.ts";

export type UsersClient = ContractClient<typeof UsersPage.contract>;
export type RoleName = (role: string) => string;

const Events = UiSchema.TaggedEnum({ WentBack: {}, WentOn: { cursor: Schema.Any } });

interface Shown {
	readonly cursor: typeof UserCursor.Type | undefined;
}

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

export function peopleList(users: UsersClient, roleName: RoleName) {
	return queryView({
		events: Events,
		name: "AdminPeopleList",
		queries: ({ cursor }: Shown) => ({ page: users.list.query({ ...(cursor === undefined ? {} : { cursor }), limit: 20 }) }),
		view: (h, { page: { next, showsUsage, users: people } }, { props: { cursor }, refreshing }) =>
			h.section
				.class("space-y-4")
				.attr("aria-label", "People")
				.children(
					Table(
						h,
						people,
						{
							empty: EmptyState(h, { description: "Whoever signs up shows up here.", title: "No people yet." }),
							label: "Everybody with an account",
							sorts: false,
						},
						(column) => [
							column.name("Person", (_, person) => whoItIs(h, person)),
							column.role("Role", roleName),
							column.createdAt("Joined", (at) => timestamp(h, at)),
							showsUsage && column("Last active", lastActiveOf, (at) => timestamp(h, at), { none: "Not in 90 days" }),
							showsUsage && column("Active days", ({ usage }) => Option.getOrUndefined(usage)?.activeDays ?? 0),
							showsUsage && column("Uses in 30 days", ({ usage }) => Option.getOrUndefined(usage)?.uses ?? 0, amountText),
						],
					),
					pager(h, {
						label: "More people",
						next: Option.getOrUndefined(Option.map(next, (after) => Events.WentOn({ cursor: after }))),
						previous: cursor === undefined ? undefined : Events.WentBack(),
						refreshing,
						things: " people",
					}),
				),
	});
}
