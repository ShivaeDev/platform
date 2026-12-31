import * as Atom from "effect/reactivity/Atom";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Permission } from "@shivaedev/access/permission.ts";
import { contractView } from "@shivaedev/client/ui/contractView.ts";
import { Permitted } from "@shivaedev/client/ui/Permitted.ts";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { Card } from "@shivaedev/kit/Card.ts";
import { Figures } from "@shivaedev/kit/Figures.ts";
import { amountText } from "#client/amountText.ts";
import { dayChart } from "#client/ui/dayChart.ts";
import { heavyUsers } from "#client/ui/overview/heavyUsers.ts";
import { LatestErrors } from "#client/ui/overview/LatestErrors.ts";
import { TroubledJobs } from "#client/ui/overview/TroubledJobs.ts";
import { quiet } from "#client/ui/quiet.ts";
import { operationShares, shares } from "#client/ui/shares.ts";
import { ErrorsPage } from "#errors/Page.ts";
import { JobsPage } from "#jobs/Page.ts";
import { OverviewPage } from "#overview/Page.ts";
import { ReadErrors, ReadJobs } from "#permissions.ts";
import type { Overview } from "#usage/schemas.ts";

interface Elsewhere<TPermission> {
	readonly path: string;
	readonly permission: TPermission;
	readonly title: string;
}

function fromAnotherPage<M, C extends View.Content<M, unknown>, const TPermission extends Permission>(
	h: Html.H<M>,
	content: C,
	{ path, permission, title }: Elsewhere<TPermission>,
) {
	const open = h.a
		.class("text-muted-foreground hover:text-foreground text-sm")
		.attrs({ "aria-label": `${title}: open the page`, href: path })
		.children("Open →");
	return Permitted(h, { key: path, part: Card(h, title, { action: open }).children(content), permission });
}

function whoStays<M>(h: Html.H<M>, stayed: Overview["stayed"]) {
	return Card(h, "Who stays", { description: "joined in the last 90 days" }).children(
		stayed.length === 0
			? quiet(h, "Shows how many new people came back, two weeks after they joined.")
			: shares(
					h,
					stayed.map(({ joined, stayed: came, weeks }) => ({
						name: `Came back after ${weeks} ${weeks === 1 ? "week" : "weeks"}`,
						share: came / joined,
						words: `${came} of ${joined}`,
					})),
				),
	);
}

function phoneList<M>(h: Html.H<M>, phones: Overview["phones"]) {
	return Card(h, "Phones", { description: "times opened in 7 days" }).children(
		h.ul.class("space-y-1 text-sm").children(
			...phones.map(({ amount, name }) =>
				h.li
					.key(name)
					.class("flex min-h-8 items-center justify-between gap-4")
					.children(h.span.class("min-w-0 wrap-anywhere").children(name), h.span.class("tabular-nums").children(amountText(amount))),
			),
		),
	);
}

function overviewScreen(overview: ContractClient<typeof OverviewPage.contract>) {
	return queryView({
		name: "AdminOverview",
		queries: () => ({ read: overview.read.query() }),
		view: (h, { read: { days, leastUsed, mostUsed, numbers, people, phones, signUps, stayed, users } }) =>
			h.div.class("space-y-4").children(
				Figures(h, [
					["People today", people.today],
					["Last 7 days", people.week],
					["Last 30 days", people.month],
					["New in 7 days", signUps.week],
					["New in 30 days", signUps.month],
				]),
				dayChart(h, "People by day", days),
				h.div
					.class("grid gap-4 md:grid-cols-2")
					.children(
						whoStays(h, stayed),
						fromAnotherPage(h, LatestErrors(h), { path: ErrorsPage.path, permission: ReadErrors, title: "Failed lately" }),
						fromAnotherPage(h, TroubledJobs(h), { path: JobsPage.path, permission: ReadJobs, title: "Jobs that need attention" }),
						Card(h, "Used most", { description: "uses in 30 days" }).children(operationShares(h, mostUsed, "Nobody has used anything yet.")),
						leastUsed.length > 0 && Card(h, "Used least", { description: "uses in 30 days" }).children(operationShares(h, leastUsed, "")),
						Card(h, "Who uses it most", { description: "uses in 30 days" }).children(heavyUsers(h, "all", users)),
						...numbers.map(({ amount, name, people: behind }) =>
							Card(h, name, { description: `${amountText(amount)} in 30 days` }).children(heavyUsers(h, name, behind)),
						),
						phones.length > 0 && phoneList(h, phones),
					),
			),
	});
}

const screenOf = Atom.family(overviewScreen);
export const OverviewScreen = contractView("AdminOverviewScreen", OverviewPage.contract, (h, api) => screenOf(api)(h, {}));
