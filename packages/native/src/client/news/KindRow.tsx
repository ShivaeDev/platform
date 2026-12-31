import { useAtomValue } from "@effect/atom-react";
import type { phonesWire } from "@shivaedev/push/generated/Phones.ts";
import { Phones } from "@shivaedev/push/generated/Phones.ts";
import { usePendingCommand } from "@shivaedev/react/client/pendingCommand.ts";
import { useAction } from "@shivaedev/react/client/resultState.ts";
import { SettingsChoice, SettingsSwitch } from "@shivaedev/react/client/settingsRows.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { openPhoneSettings, phoneSettings } from "#client/phoneSettings.ts";
import { askForPush, pushPermission } from "#client/pushPermission.ts";

export type News = (typeof phonesWire)["news"]["success"]["Type"];

const CHOICES = [
	{ label: "With sound", value: "sound" },
	{ label: "Silent", value: "silent" },
	{ label: "Off", value: "off" },
] as const;

interface Chosen {
	readonly silent?: boolean;
	readonly wanted: boolean;
}

type Choice = (typeof CHOICES)[number]["value"];

function choiceOf({ silent, wanted }: Pick<News[number], "silent" | "wanted">): Choice {
	if (!wanted) {
		return "off";
	}
	return silent ? "silent" : "sound";
}

export function KindRow({ news }: { readonly news: News[number] }) {
	const permission = useAtomValue(pushPermission);
	const settings = useAtomValue(phoneSettings);
	if (permission.status === "unavailable") {
		return null;
	}
	if (permission.status !== "on") {
		return <Unasked denied={permission.status === "denied"} news={news} />;
	}
	const { platform } = permission.registration;
	// Android's own settings turn a kind off. The app has a switch for one that it starts without, and for one that somebody chose here.
	if (platform === "android" && settings !== undefined && news.wanted && !news.chosen) {
		return null;
	}
	return <Kind news={news} switches={platform === "android" || news.quiet} />;
}

function Unasked({ denied, news }: { readonly denied: boolean; readonly news: News[number] }) {
	const { detail, kind, label } = news;
	const choose = useAction(useClient(Phones).choose);
	const ask = useAction(askForPush);
	const open = useAction(openPhoneSettings);
	function handleTurn() {
		if (denied) {
			return open.dispatch();
		}
		ask.dispatch();
		choose.dispatch({ kind, wanted: true });
	}
	return (
		<SettingsSwitch
			busy={ask.pending || choose.pending}
			detail={denied ? "Blocked in the phone’s settings" : (detail ?? undefined)}
			label={label}
			on={false}
			onTurn={handleTurn}
		/>
	);
}

function Kind({ news, switches }: { readonly news: News[number]; readonly switches: boolean }) {
	const { detail, kind, label } = news;
	const phones = useClient(Phones);
	const choice = usePendingCommand(
		{ run: (chosen: Chosen) => phones.choose.run({ kind, ...chosen }), runtime: phones.choose.runtime },
		{ value: choiceOf(news), wanted: ({ silent = news.silent, wanted }) => choiceOf({ silent, wanted }) },
	);
	const row = { busy: choice.pending, detail: detail ?? undefined, label };
	if (switches) {
		return <SettingsSwitch {...row} on={choice.value !== "off"} onTurn={(wanted) => choice.dispatch({ wanted })} />;
	}
	return (
		<SettingsChoice
			{...row}
			onChoose={(chosen) => choice.dispatch(chosen === "off" ? { wanted: false } : { silent: chosen === "silent", wanted: true })}
			options={CHOICES}
			value={choice.value}
		/>
	);
}
