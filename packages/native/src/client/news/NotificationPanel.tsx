import { useAtomValue } from "@effect/atom-react";
import { Option } from "effect";
import type { phonesWire } from "@shivaedev/push/generated/Phones.ts";
import { Phones } from "@shivaedev/push/generated/Phones.ts";
import { usePendingCommand } from "@shivaedev/react/client/pendingCommand.ts";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useAction, useQuery } from "@shivaedev/react/client/resultState.ts";
import { SettingsGroup, SettingsNote, SettingsRow, SettingsSection, SettingsSwitch } from "@shivaedev/react/client/settingsRows.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { askForPush, type PushPermission, pushPermission } from "#client/pushPermission.ts";

type News = (typeof phonesWire)["news"]["success"]["Type"];
type Status = PushPermission["status"];

export function NotificationPanel() {
	const { status } = useAtomValue(pushPermission);
	if (status === "unavailable") {
		return null;
	}
	return <OnPhone status={status} />;
}

function OnPhone({ status }: { readonly status: Status }) {
	const news = useQuery(useClient(Phones).news.query());
	return (
		<SettingsSection title="Notifications">
			<QueryView content={(kinds) => <Choices news={kinds} status={status} />} query={news} />
		</SettingsSection>
	);
}

function Choices({ news, status }: { readonly news: News; readonly status: Status }) {
	if (status === "denied") {
		return <SettingsNote>This phone blocks the app’s notifications. Allow them in the phone’s settings.</SettingsNote>;
	}
	if (status === "off") {
		return <TurnOn news={news} />;
	}
	return (
		<SettingsGroup>
			{news.map((kind) => (
				<Kind key={kind.kind} news={kind} />
			))}
		</SettingsGroup>
	);
}

function TurnOn({ news }: { readonly news: News }) {
	const { cause, dispatch, pending } = useAction(askForPush);
	return (
		<>
			<SettingsGroup>
				<SettingsRow busy={pending} detail={news.map(({ label }) => label).join(" · ")} label="Turn on notifications" onPress={() => dispatch()} />
			</SettingsGroup>
			<p className="text-destructive px-1 text-sm empty:-mt-2" role="status">
				{Option.isSome(cause) ? "That did not work. Try again later." : ""}
			</p>
		</>
	);
}

function Kind({ news: { detail, kind, label, wanted } }: { readonly news: News[number] }) {
	const phones = useClient(Phones);
	const choice = usePendingCommand(
		{ run: (on: boolean) => phones.choose.run({ kind, wanted: on }), runtime: phones.choose.runtime },
		{ value: wanted, wanted: (on) => on },
	);
	return <SettingsSwitch busy={choice.pending} detail={detail ?? undefined} label={label} on={choice.value} onTurn={choice.dispatch} />;
}
