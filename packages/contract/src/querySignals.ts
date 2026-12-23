import * as Atom from "effect/reactivity/Atom";
import type { LiveStatus } from "#live.ts";

export interface QuerySignals {
	readonly completed: number;
	readonly pending: boolean;
	readonly subscription: "disabled" | "opening" | "open" | "refused";
}

const states = new WeakMap<Atom.Atom<unknown>, Atom.Writable<QuerySignals>>();
const subscriptions = new WeakMap<Atom.Atom<unknown>, Atom.Atom<LiveStatus<unknown>>>();

export function makeQuerySignals(): Atom.Writable<QuerySignals> {
	return Atom.make<QuerySignals>({ completed: 0, pending: true, subscription: "disabled" });
}

export function querySignals(query: Atom.Atom<unknown>): Atom.Writable<QuerySignals> {
	let state = states.get(query);
	if (state === undefined) {
		state = makeQuerySignals();
		states.set(query, state);
	}
	return state;
}

export function querySubscription(query: Atom.Atom<unknown>): Atom.Atom<LiveStatus<unknown>> | undefined {
	return subscriptions.get(query);
}

export function recordQuerySignals(query: Atom.Atom<unknown>, signals: Atom.Writable<QuerySignals>, subscription?: Atom.Atom<LiveStatus<unknown>>) {
	states.set(query, signals);
	if (subscription !== undefined) {
		subscriptions.set(query, subscription);
	}
}

export function shareQuerySignals(query: Atom.Atom<unknown>, source: Atom.Atom<unknown>) {
	recordQuerySignals(query, querySignals(source), querySubscription(source));
}
