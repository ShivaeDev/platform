import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { amountText } from "#client/amountText.ts";
import { DayChart } from "#client/DayChart.tsx";
import { Figure, Figures } from "#client/Figures.tsx";
import { HeavyUsers } from "#client/HeavyUsers.tsx";
import { LatestErrors } from "#client/LatestErrors.tsx";
import { OperationBars } from "#client/OperationBars.tsx";
import { Panel } from "#client/Panel.tsx";
import { TroubledJobs } from "#client/TroubledJobs.tsx";
import { WhoStays } from "#client/WhoStays.tsx";
import { OverviewPage } from "#overview/Page.ts";
import type { Overview } from "#usage/schemas.ts";

export function OverviewView() {
	const overview = useQuery(useClient(OverviewPage.contract).read.query());
	return <QueryView content={(value) => <OverviewPanels overview={value} />} query={overview} />;
}

function OverviewPanels({ overview }: { readonly overview: Overview }) {
	const { days, mostUsed, numbers, people, phones, signUps, users } = overview;
	return (
		<div className="space-y-4">
			<Figures>
				<Figure label="People today" value={people.today} />
				<Figure label="Last 7 days" value={people.week} />
				<Figure label="Last 30 days" value={people.month} />
				<Figure label="New in 7 days" value={signUps.week} />
				<Figure label="New in 30 days" value={signUps.month} />
			</Figures>
			<Panel note="last 30 days" title="People by day">
				<DayChart days={days} unit="people" />
			</Panel>
			<div className="grid gap-4 md:grid-cols-2">
				<WhoStays stayed={overview.stayed} />
				<LatestErrors />
				<TroubledJobs />
				<Panel note="uses in 30 days" title="Used most">
					<OperationBars empty="Nobody has used anything yet." operations={mostUsed} />
				</Panel>
				<LeastUsed operations={overview.leastUsed} />
				<Panel note="uses in 30 days" title="Who uses it most">
					<HeavyUsers people={users} />
				</Panel>
				<Phones phones={phones} />
				{numbers.map((number) => (
					<Panel key={number.name} note={`${amountText(number.amount)} in 30 days`} title={number.name}>
						<HeavyUsers people={number.people} />
					</Panel>
				))}
			</div>
		</div>
	);
}

function Phones({ phones }: { readonly phones: Overview["phones"] }) {
	if (phones.length === 0) {
		return null;
	}
	return (
		<Panel note="times opened in 7 days" title="Phones">
			<ul className="space-y-1 text-sm">
				{phones.map(({ amount, name }) => (
					<li className="flex min-h-8 items-center justify-between gap-4" key={name}>
						<span className="min-w-0 wrap-anywhere">{name}</span>
						<span className="tabular-nums">{amountText(amount)}</span>
					</li>
				))}
			</ul>
		</Panel>
	);
}

function LeastUsed({ operations }: { readonly operations: Overview["leastUsed"] }) {
	if (operations.length === 0) {
		return null;
	}
	return (
		<Panel note="uses in 30 days" title="Used least">
			<OperationBars empty="" operations={operations} />
		</Panel>
	);
}
