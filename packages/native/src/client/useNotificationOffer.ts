import { useAtomValue } from "@effect/atom-react";
import { Option } from "effect";
import { Phones } from "@shivaedev/push/generated/Phones.ts";
import { useAction, useQuery } from "@shivaedev/react/client/resultState.ts";
import { useClient } from "@shivaedev/react/client/useClient.ts";
import { askForPush, pushPermission } from "#client/pushPermission.ts";

export interface NotificationOffer {
	readonly accept: () => void;
	readonly decline: () => void;
	readonly pending: boolean;
}

// The app may ask here whether the person wants this kind of news on this phone. It is undefined once they answered.
export function useNotificationOffer(kind: string): NotificationOffer | undefined {
	const phones = useClient(Phones);
	const { status } = useAtomValue(pushPermission);
	const news = useQuery(phones.news.query());
	const choose = useAction(phones.choose);
	const ask = useAction(askForPush);
	const offered = Option.getOrUndefined(news.data)?.find((listed) => listed.kind === kind);
	if (offered === undefined || offered.chosen || !(status === "off" || (status === "on" && !offered.wanted))) {
		return undefined;
	}
	const { wanted } = offered;
	return {
		accept: () => {
			if (status === "off") {
				ask.dispatch();
			}
			if (!wanted) {
				choose.dispatch({ kind, wanted: true });
			}
		},
		// A no keeps the switch as it is, so the kind comes when the person turns notifications on later.
		decline: () => choose.dispatch({ kind, wanted }),
		pending: ask.pending || choose.pending,
	};
}
