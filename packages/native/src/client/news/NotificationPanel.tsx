import { useAtomValue } from "@effect/atom-react";
import { Option } from "effect";
import { Phones } from "@shivaedev/push/generated/Phones.ts";
import { QueryView } from "@shivaedev/react/client/QueryView.ts";
import { useAction, useQuery } from "@shivaedev/react/client/resultState.ts";
import { SettingsGroup, SettingsNote, SettingsRow, SettingsSection } from "@shivaedev/react/client/settingsRows.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { KindRow, type News } from "#client/news/KindRow.tsx";
import { PhoneSettingsRow } from "#client/news/PhoneSettingsRow.tsx";
import { phoneSettings } from "#client/phoneSettings.ts";
import { askForPush, type PushPermission, pushPermission } from "#client/pushPermission.ts";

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
	const settings = useAtomValue(phoneSettings);
	if (status === "off") {
		return <TurnOn news={news} />;
	}
	if (status === "denied" && settings === undefined) {
		return <SettingsNote>This phone blocks the app’s notifications. Allow them in the phone’s settings.</SettingsNote>;
	}
	const kinds = status === "on" ? news : [];
	return (
		<SettingsGroup>
			{kinds.map((kind) => (
				<KindRow key={kind.kind} news={kind} />
			))}
			<PhoneSettingsRow />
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
