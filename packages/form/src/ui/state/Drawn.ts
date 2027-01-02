import type { Says } from "@shivaedev/client/ui/says.ts";
import type { Values } from "#ui/schema/Plan.ts";

interface Offer {
	readonly among: readonly unknown[];
	readonly must: boolean;
	readonly none: unknown;
	readonly query?: unknown;
}

// What the form's view drew last. A view decides by itself which fields it shows, so the form learns it only by drawing.
export interface Drawn {
	// The fields whose choices are not here, by the query that will bring them, or nothing where another field has to be answered first.
	readonly asks: Map<string, { readonly must: boolean; readonly none: unknown; readonly query: unknown }>;
	asksAtFirst: Drawn["asks"];
	atFirst: ReadonlyMap<string, Offer>;
	readonly files: Map<string, boolean>;
	followed: string;
	readonly follows: Map<string, unknown>;
	readonly found: Map<string, readonly (readonly [at: number, word: string, more?: string | undefined])[]>;
	hand: Set<string>;
	handBefore: ReadonlySet<string>;
	heard: ReadonlyMap<string, string>;
	readonly names: Map<string, string>;
	readonly offers: Map<string, Offer>;
	readonly reads: Map<string, (value: unknown) => string>;
	readonly rows: Set<string>;
	readonly said: Set<string>;
	savesItself: boolean;
	says?: Says<unknown> | undefined;
	sendsMore: boolean;
}

export function nothingDrawn(): Drawn {
	return {
		asks: new Map(),
		asksAtFirst: new Map(),
		atFirst: new Map(),
		files: new Map(),
		followed: "",
		follows: new Map(),
		found: new Map(),
		hand: new Set(),
		handBefore: new Set(),
		heard: new Map(),
		names: new Map(),
		offers: new Map(),
		reads: new Map(),
		rows: new Set(),
		said: new Set(),
		savesItself: false,
		sendsMore: false,
	};
}

export function forgetDrawn(drawn: Drawn) {
	drawn.asks.clear();
	drawn.follows.clear();
	drawn.handBefore = drawn.hand;
	drawn.hand = new Set();
	drawn.names.clear();
	drawn.offers.clear();
	drawn.reads.clear();
	drawn.rows.clear();
	drawn.said.clear();
	drawn.savesItself = false;
	drawn.sendsMore = false;
}

export function isInside(path: string, name: string): boolean {
	return path === name || path.startsWith(`${name}.`);
}

export function onScreen({ names, rows }: Drawn, byHand: readonly string[], typed: Values): Values {
	return Object.fromEntries(
		Object.entries(typed).filter(
			([path]) => !byHand.includes(path) || [...names.keys()].some((name) => path === name || (isInside(path, name) && !rows.has(name))),
		),
	);
}
