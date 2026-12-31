import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import type { Permission } from "@shivaedev/access/permission.ts";
import { queryView } from "@shivaedev/client/ui/queryView.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { Card } from "@shivaedev/kit/Card.ts";
import { amountText } from "#client/amountText.ts";
import { dayChart } from "#client/ui/dayChart.ts";
import { figures } from "#client/ui/figures.ts";
import { heavyUsers } from "#client/ui/overview/heavyUsers.ts";
import { latestErrors } from "#client/ui/overview/latestErrors.ts";
import { troubledJobs } from "#client/ui/overview/troubledJobs.ts";
import { Permitted } from "#client/ui/Permitted.ts";
import { quiet } from "#client/ui/quiet.ts";
import { operationShares, shares } from "#client/ui/shares.ts";
import { ErrorsPage } from "#errors/Page.ts";
import { JobsPage } from "#jobs/Page.ts";
import type { OverviewPage } from "#overview/Page.ts";
import { ReadErrors, ReadJobs } from "#permissions.ts";
import type { Overview } from "#usage/schemas.ts";

interface Clients {
	readonly errors: ContractClient<typeof ErrorsPage.contract>;
	readonly jobs: ContractClient<typeof JobsPage.contract>;
	readonly overview: ContractClient<typeof OverviewPage.contract>;
}

interface Elsewhere {
	readonly path: string;
	readonly permission: Permission;
	readonly title: string;
}

function fromAnotherPage<M, C extends View.Content<M, unknown>>(h: Html.H<M>, content: C, { path, permission, title }: Elsewhere) {
	const open = h.a
		.class("text-muted-foreground hover:text-foreground text-sm")
		.attrs({ "aria-label": `${title}: open the page`, href: path })
		.children("Open →");
	return Permitted(h, { key: path, props: { permission }, slots: { otherwise: h.span, part: Card(h, { action: open, title }).children(content) } });
}

function whoStays<M>(h: Html.H<M>, stayed: Overview["stayed"]) {
	return Card(h, { description: "joined in the last 90 days", title: "Who stays" }).children(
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
	return Card(h, { description: "times opened in 7 days", title: "Phones" }).children(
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

export function overviewScreen({ errors, jobs, overview }: Clients) {
	const LatestErrors = latestErrors(errors);
	const TroubledJobs = troubledJobs(jobs);
	return queryView({
		name: "AdminOverview",
		queries: () => ({ read: overview.read.query() }),
		view: (h, { read: { days, leastUsed, mostUsed, numbers, people, phones, signUps, stayed, users } }) =>
			h.div.class("space-y-4").children(
				figures(h, [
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
						fromAnotherPage(h, LatestErrors(h, {}), { path: ErrorsPage.path, permission: ReadErrors, title: "Failed lately" }),
						fromAnotherPage(h, TroubledJobs(h, {}), { path: JobsPage.path, permission: ReadJobs, title: "Jobs that need attention" }),
						Card(h, { description: "uses in 30 days", title: "Used most" }).children(operationShares(h, mostUsed, "Nobody has used anything yet.")),
						leastUsed.length > 0 && Card(h, { description: "uses in 30 days", title: "Used least" }).children(operationShares(h, leastUsed, "")),
						Card(h, { description: "uses in 30 days", title: "Who uses it most" }).children(heavyUsers(h, "all", users)),
						...numbers.map(({ amount, name, people: behind }) =>
							Card(h, { description: `${amountText(amount)} in 30 days`, title: name }).children(heavyUsers(h, name, behind)),
						),
						phones.length > 0 && phoneList(h, phones),
					),
			),
	});
}
