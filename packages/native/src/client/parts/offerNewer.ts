import { findNewerPage, type NewerPage } from "@shivaedev/contract/newerPage.ts";

type Offer = Omit<NewerPage, "hostIsAhead">;

interface Offers {
	readonly host: Offer | undefined;
	readonly store: Offer | "downloading" | undefined;
}

let offers: Offers = { host: undefined, store: undefined };

// Both the host and the store can know of something newer, and the person gets one offer. A page that is already on the phone comes first,
// because it needs only a restart. Otherwise the store part's step comes before the store page that the host would send people to.
export function offerNewer(found: Partial<Offers>): void {
	offers = { ...offers, ...found };
	const { host, store } = offers;
	const next = host?.by === "restart" || store === undefined ? host : store;
	findNewerPage(next === undefined || next === "downloading" ? undefined : { ...next, hostIsAhead: host !== undefined });
}
