import { Option } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { Html } from "effect/ui/html";
import { contractView } from "@shivaedev/client/ui/contractView.ts";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import { Card } from "@shivaedev/kit/Card.ts";
import { Facts } from "@shivaedev/kit/Facts.ts";
import { Figures } from "@shivaedev/kit/Figures.ts";
import { Timestamp } from "@shivaedev/kit/Timestamp.ts";
import { amountText } from "#client/amountText.ts";
import { nameTitle } from "#client/nameTitle.ts";
import { dayChart } from "#client/ui/dayChart.ts";
import { deletion } from "#client/ui/people/deletion.ts";
import type { UsersClient } from "#client/ui/people/list.ts";
import { roleChoice } from "#client/ui/people/roleChoice.ts";
import { operationShares } from "#client/ui/shares.ts";
import type { PersonActivity } from "#usage/schemas.ts";
import type { PersonDetail } from "#users/List.ts";
import { UsersPage } from "#users/Page.ts";

function activityOf<M>(h: Html.H<M>, { activeDays, days, numbers, operations, uses }: PersonActivity) {
	return h.div
		.class("space-y-4")
		.children(
			Figures(h, [
				["Active days", activeDays],
				["Uses", amountText(uses)],
				...numbers.map(({ amount, name }) => [name, amountText(amount)] as const),
			]),
			dayChart(h, "Uses by day", days),
			Card(h, "By feature", { description: "uses in 30 days" }).children(operationShares(h, operations, "Nothing in the last 30 days.")),
		);
}

function personView(users: UsersClient) {
	const Deletion = deletion(users);
	function account<M>(h: Html.H<M>, person: PersonDetail) {
		const { activity, canChangeRoles, user } = person;
		const lastActive = Option.map(activity, ({ lastActiveAt }) =>
			Option.match(lastActiveAt, { onNone: () => "Not in 90 days", onSome: (at) => Timestamp(h, at) }),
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
				Facts(h, [
					["Role", canChangeRoles ? roleChoice(h, users, person) : nameTitle(user.role)],
					["Joined", Timestamp(h, user.createdAt)],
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

const screenOf = Atom.family(personView);
export const PersonView = contractView("AdminPersonView", UsersPage.contract, (h, api, given: { readonly userId: string }) =>
	screenOf(api)(h, { props: given }),
);
