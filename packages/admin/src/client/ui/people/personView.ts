import { Option } from "effect";
import type { Html } from "effect/ui/html";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { Card } from "@shivaedev/kit/Card.ts";
import { amountText } from "#client/amountText.ts";
import { dayChart } from "#client/ui/dayChart.ts";
import { facts } from "#client/ui/facts.ts";
import { figures } from "#client/ui/figures.ts";
import { deletion } from "#client/ui/people/deletion.ts";
import type { RoleName, UsersClient } from "#client/ui/people/list.ts";
import { roleChoice } from "#client/ui/people/roleChoice.ts";
import { operationShares } from "#client/ui/shares.ts";
import { timestamp } from "#client/ui/timestamp.ts";
import type { PersonActivity } from "#usage/schemas.ts";
import type { PersonDetail } from "#users/List.ts";

function activityOf<M>(h: Html.H<M>, { activeDays, days, numbers, operations, uses }: PersonActivity) {
	return h.div
		.class("space-y-4")
		.children(
			figures(h, [
				["Active days", activeDays],
				["Uses", amountText(uses)],
				...numbers.map(({ amount, name }) => [name, amountText(amount)] as const),
			]),
			dayChart(h, "Uses by day", days),
			Card(h, { description: "uses in 30 days", title: "By feature" }).children(operationShares(h, operations, "Nothing in the last 30 days.")),
		);
}

export function personView(users: UsersClient, roleName: RoleName) {
	const Deletion = deletion(users);
	const RoleChoice = roleChoice(users, roleName);
	function account<M>(h: Html.H<M>, { activity, canChangeRoles, roles, user }: PersonDetail) {
		const lastActive = Option.map(activity, ({ lastActiveAt }) =>
			Option.match(lastActiveAt, { onNone: () => "Not in 90 days", onSome: (at) => timestamp(h, at) }),
		);
		return h.section
			.class("bg-card space-y-4 rounded-lg border p-4 sm:p-5")
			.attr("aria-label", "Account")
			.children(
				h.div(
					h.h2.class("text-lg font-semibold wrap-anywhere").children(user.name),
					user.username !== undefined && h.p.class("text-muted-foreground").children(h.span.class("sr-only").children("Username: "), user.username),
					h.p.class("text-muted-foreground text-sm wrap-anywhere").children(user.email),
				),
				facts(h, [
					["Role", canChangeRoles ? RoleChoice(h, { props: { roles, user } }) : roleName(user.role)],
					["Joined", timestamp(h, user.createdAt)],
					...Option.toArray(lastActive).map((shown) => ["Last active", shown] as const),
				]),
			);
	}
	return queryView({
		name: "AdminPerson",
		queries: ({ userId }: { readonly userId: string }) => ({ person: users.person.query({ userId }) }),
		view: (h, { person }) =>
			h.div
				.class("space-y-4")
				.children(
					account(h, person),
					Option.isSome(person.activity) && activityOf(h, person.activity.value),
					person.canDelete && Deletion(h, { props: { email: person.user.email, userId: person.user.id } }),
				),
	});
}
