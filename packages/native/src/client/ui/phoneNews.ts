import { Option } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import type { AtomRegistry } from "effect/reactivity/AtomRegistry";
import { UiAtom } from "effect/ui";
import { tellingRefreshes } from "@shivaedev/client/ui/failedRefreshes.ts";
import type { ForSignedIn, NeedsContract } from "@shivaedev/client/ui/needs.ts";
import { watchingSession } from "@shivaedev/client/ui/refusedSession.ts";
import { runningApp } from "@shivaedev/client/ui/runningApp.ts";
import type { ContractClient } from "@shivaedev/contract/makeClient.ts";
import { Phones, type phonesWire } from "@shivaedev/push/generated/Phones.ts";
import type { PushRegistration } from "@shivaedev/push/wire.ts";
import { phoneSettings } from "#client/phoneSettings.ts";
import { pushPermission } from "#client/pushPermission.ts";
import { declinedNews } from "#client/ui/declinedNews.ts";

export type News = (typeof phonesWire)["news"]["success"]["Type"][number];

export type NeedsPhone = AtomRegistry | ForSignedIn | NeedsContract<"phones">;

// What readers see ends up in the app's log, so the phone's address and its key are not in here.
export interface PhoneNews {
	readonly declined: readonly string[];
	readonly kinds: readonly News[] | undefined;
	readonly opensSettings: boolean;
	readonly platform: PushRegistration["platform"] | undefined;
	readonly status: "denied" | "off" | "on";
}

const readNews = Atom.family((phones: ContractClient<typeof Phones>) => tellingRefreshes(watchingSession(phones.news.query())));

// What this phone may show and what the person wants to hear of. It is undefined on the web, and nothing is asked of the host there.
export const phoneNews = Atom.make((get): PhoneNews | undefined => {
	const permission = get(pushPermission);
	const phones = get(runningApp)?.client.clientFor(Phones);
	if (permission.status === "unavailable" || phones === undefined) {
		return undefined;
	}
	return {
		declined: get(declinedNews),
		kinds: Option.getOrUndefined(AsyncResult.value(get(readNews(phones)))),
		opensSettings: get(phoneSettings) !== undefined,
		platform: permission.status === "on" ? permission.registration.platform : undefined,
		status: permission.status,
	};
});

export const PhoneNewsNow = UiAtom.share(phoneNews, { name: "PhoneNews" });

export function offeredKind({ declined, kinds, status }: PhoneNews, kind: string) {
	const news = kinds?.find((listed) => listed.kind === kind);
	if (news === undefined || status === "denied" || declined.includes(kind) || (news.chosen && !news.wanted)) {
		return undefined;
	}
	return status === "off" || !news.wanted ? news : undefined;
}
