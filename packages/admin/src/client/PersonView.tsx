import { useParams } from "@tanstack/react-router";
import { Option } from "effect";
import type { ReactNode } from "react";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { amountText } from "#client/amountText.ts";
import { DayChart } from "#client/DayChart.tsx";
import { DeletePerson } from "#client/DeletePerson.tsx";
import { Figure, Figures } from "#client/Figures.tsx";
import { OperationBars } from "#client/OperationBars.tsx";
import { Panel } from "#client/Panel.tsx";
import { PersonRole } from "#client/PersonRole.tsx";
import { Timestamp } from "#client/Timestamp.ts";
import { Username } from "#client/UsersTable.tsx";
import type { PersonActivity } from "#usage/schemas.ts";
import type { PersonDetail } from "#users/List.ts";
import { UsersPage } from "#users/Page.ts";

export function PersonView() {
	const { userId } = useParams({ from: "/_admin/admin/users/$userId" });
	const person = useQuery(useClient(UsersPage.contract).person.query({ userId }));
	return <QueryView content={(detail) => <Person detail={detail} />} query={person} />;
}

function Person({ detail }: { readonly detail: PersonDetail }) {
	const { activity, user } = detail;
	return (
		<div className="space-y-4">
			<section aria-label="Account" className="bg-card space-y-4 rounded-lg border p-4 sm:p-5">
				<div>
					<h2 className="text-lg font-semibold wrap-anywhere">{user.name}</h2>
					<Username username={user.username} />
					<p className="text-muted-foreground text-sm wrap-anywhere">{user.email}</p>
				</div>
				<dl className="grid gap-4 text-sm sm:grid-cols-3">
					<Fact label="Role">
						<PersonRole detail={detail} />
					</Fact>
					<Fact label="Joined">
						<Timestamp time={user.createdAt} />
					</Fact>
					<LastActive activity={activity} />
				</dl>
			</section>
			<Activity activity={activity} />
			<DeletePerson detail={detail} />
		</div>
	);
}

function Fact({ children, label }: { readonly children: ReactNode; readonly label: string }) {
	return (
		<div className="min-w-0">
			<dt className="text-muted-foreground mb-1">{label}</dt>
			<dd>{children}</dd>
		</div>
	);
}

function LastActive({ activity }: Pick<PersonDetail, "activity">) {
	if (Option.isNone(activity)) {
		return null;
	}
	return (
		<Fact label="Last active">
			{Option.match(activity.value.lastActiveAt, { onNone: () => "No activity lately", onSome: (time) => <Timestamp time={time} /> })}
		</Fact>
	);
}

function Activity({ activity }: Pick<PersonDetail, "activity">) {
	if (Option.isNone(activity)) {
		return null;
	}
	return <ActivityPanels activity={activity.value} />;
}

function ActivityPanels({ activity: { activeDays, days, numbers, operations, uses } }: { readonly activity: PersonActivity }) {
	return (
		<>
			<Figures>
				<Figure label="Active days" value={activeDays} />
				<Figure label="Uses" value={amountText(uses)} />
				{numbers.map(({ amount, name }) => (
					<Figure key={name} label={name} value={amountText(amount)} />
				))}
			</Figures>
			<Panel note="last 30 days" title="Uses by day">
				<DayChart days={days} unit="uses" />
			</Panel>
			<Panel note="uses in 30 days" title="By feature">
				<OperationBars empty="Nothing in the last 30 days." operations={operations} />
			</Panel>
		</>
	);
}
