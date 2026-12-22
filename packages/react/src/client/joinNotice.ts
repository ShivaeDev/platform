import { type Hosts, publishRefresh, type RefreshNotice } from "#client/refreshNotice.ts";

interface SharedNotice {
	dismiss: (() => void) | undefined;
	readonly readers: Set<() => void>;
	retried: boolean;
}

export interface Reader {
	readonly failedAgain: () => void;
	readonly leave: (notice: "goes" | "stays") => void;
}

const shownIn = new WeakMap<object, Map<string, SharedNotice>>();

// An outage fails every query of a page at once, so the queries that say the same share one notice, which reads them all again and goes with
// the last of them. Nobody can retry a notice without a Retry, so that one is news, which stays when its page is left.
export function joinNotice(told: RefreshNotice, retry: () => void, hosts: Hosts & { readonly store: NonNullable<Hosts["store"]> }): Reader {
	const shown = shownIn.get(hosts.store) ?? new Map<string, SharedNotice>();
	shownIn.set(hosts.store, shown);
	const notice: SharedNotice = shown.get(told.key) ?? { dismiss: undefined, readers: new Set(), retried: false };
	shown.set(told.key, notice);
	function retryAll() {
		notice.retried = true;
		for (const each of notice.readers) {
			each();
		}
	}
	function show() {
		notice.dismiss?.();
		notice.retried = false;
		notice.dismiss = publishRefresh(told, retryAll, hosts);
	}
	if (notice.readers.size === 0) {
		show();
	}
	notice.readers.add(retry);
	return {
		failedAgain: () => {
			if (notice.retried) {
				show();
			}
		},
		leave: (last) => {
			notice.readers.delete(retry);
			if (notice.readers.size === 0 && last === "goes") {
				shown.delete(told.key);
				notice.dismiss?.();
			}
		},
	};
}
