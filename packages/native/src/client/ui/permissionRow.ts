import type { Html } from "effect/ui/html";
import { send } from "@shivaedev/client/ui/send.ts";
import { ListRow } from "@shivaedev/kit/ListRow.ts";
import { askPerson, openSettings, phoneFails } from "#client/ui/commands.ts";
import type { News, PhoneNews } from "#client/ui/phoneNews.ts";

function namesOf(kinds: readonly News[]) {
	return kinds.length === 0 ? undefined : kinds.map(({ label }) => label).join(" · ");
}

export function settingsRow<M>(h: Html.H<M>, words: string, kinds: readonly News[] = []) {
	return ListRow(h, words, { hint: namesOf(kinds), runs: send(openSettings, undefined, phoneFails) });
}

// What stands there while this phone shows no notifications of the app. The phone alone knows that, so it does not wait for the host.
export function permissionRow<M>(h: Html.H<M>, { kinds = [], opensSettings }: PhoneNews, status: "denied" | "off") {
	if (status === "off") {
		return ListRow(h, "Turn on notifications", { hint: namesOf(kinds), runs: send(askPerson, undefined, phoneFails) });
	}
	return opensSettings
		? settingsRow(h, "Allow notifications in the phone’s settings", kinds)
		: h.p.attr("tabindex", "-1").children("This phone blocks the app’s notifications. Allow them in the phone’s settings.");
}
