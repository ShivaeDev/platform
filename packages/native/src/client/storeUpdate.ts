import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import type { NativeFailed } from "#client/NativeFailed.ts";
import { pageOffer } from "#client/pageOffer.ts";

// With inApp the update downloads while the person keeps using the app, and without it the store's page has it. The progress goes from 0
// to 1 and is missing until the store says it.
export type StoreUpdate =
	| { readonly status: "none" }
	| { readonly inApp: boolean; readonly status: "available" }
	| { readonly progress?: number; readonly status: "downloading" }
	| { readonly status: "ready" };

const offered = pageOffer<StoreUpdate, void, NativeFailed>({ status: "none" }, Effect.void);
export const offerStoreUpdates = offered.offer;

// What the store offers the running app. It stays "none" on the web and in an app without the storeUpdates part.
export const storeUpdate: Atom.Atom<StoreUpdate> = offered.atom;

export const updateFromStore = Atom.fn<void>()(() => offered.act);
