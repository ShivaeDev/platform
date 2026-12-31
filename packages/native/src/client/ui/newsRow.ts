import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import type { Pairs } from "@shivaedev/kit/Choices.ts";
import { Select } from "@shivaedev/kit/Select.ts";
import { Switch } from "@shivaedev/kit/Switch.ts";
import { choose } from "#client/ui/commands.ts";
import type { News, PhoneNews } from "#client/ui/phoneNews.ts";

type Choice = "off" | "silent" | "sound";

const CHOICES: Pairs<Choice> = [
	["sound", "With sound"],
	["silent", "Silent"],
	["off", "Off"],
];

function choiceOf({ silent, wanted }: News): Choice {
	if (!wanted) {
		return "off";
	}
	return silent ? "silent" : "sound";
}

// The row shows what the host still has, so the person chooses again. A "Retry" would undo what they chose in the meantime.
const saves = { failures: { RpcClientError: () => ({ message: "That was not saved. Check your connection and choose again." }) } };

// What somebody chooses about one kind of news on a phone that may show notifications.
export function newsRow<M>(h: Html.H<M>, platform: PhoneNews["platform"], news: News) {
	const { detail, kind, label, quiet, wanted } = news;
	const hint = detail ?? undefined;
	if (platform === "android" || quiet) {
		return Switch(h, label, { hint, runs: (on) => send(choose, { kind, wanted: on }, saves) }).checked(wanted);
	}
	return Select(h, label, CHOICES, {
		hint,
		runs: (picked) => send(choose, picked === "off" ? { kind, wanted: false } : { kind, silent: picked === "silent", wanted: true }, saves),
		value: choiceOf(news),
	});
}
