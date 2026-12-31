// native, client/news/KindRow.tsx. What somebody hears of on their phone: a switch, or one of three. Both are saved at once.
import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { Choices } from "#Choices.ts";
import { Switch } from "#Switch.ts";
import { api } from "#test/uses/api.ts";

const SOUNDS = [
	["sound", "With sound"],
	["silent", "Silent"],
	["off", "Off"],
] as const;

interface News {
	readonly detail: string | null;
	readonly kind: string;
	readonly label: string;
	readonly sound: "off" | "silent" | "sound";
}

export function NewsRow<M>(h: Html.H<M>, { android, news }: { readonly android: boolean; readonly news: News }) {
	const { detail: hint, kind, label, sound } = news;
	return android
		? Switch(h, label, { hint, runs: (on) => send(api.phones.choose, { kind, sound: on ? "sound" : "off" }) }).checked(sound !== "off")
		: Choices(h, label, SOUNDS, { hint, runs: (picked) => send(api.phones.choose, { kind, sound: picked }), value: sound });
}
