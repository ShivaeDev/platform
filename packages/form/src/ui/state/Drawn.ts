import type { Says } from "@shivaedev/client/ui/says.ts";
import type { Values } from "#ui/schema/Plan.ts";

interface Offer {
	readonly among: readonly unknown[];
	readonly must: boolean;
	readonly none: unknown;
}

// What the form's view drew last. A view decides by itself which fields it shows, so the form learns it only by drawing.
export interface Drawn {
	atFirst: ReadonlyMap<string, Offer>;
	readonly entries: Map<string, readonly unknown[]>;
	readonly files: Map<string, boolean>;
	readonly found: Map<string, readonly (readonly [at: number, word: string, more?: string | undefined])[]>;
	readonly full: Set<string>;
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
		atFirst: new Map(),
		entries: new Map(),
		files: new Map(),
		found: new Map(),
		full: new Set(),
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
	drawn.entries.clear();
	drawn.full.clear();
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

// What somebody typed into a field that has left the screen since is not theirs to send any more.
export function onScreen({ names, rows }: Drawn, byHand: readonly string[], typed: Values): Values {
	return Object.fromEntries(
		Object.entries(typed).filter(
			([path]) => !byHand.includes(path) || [...names.keys()].some((name) => path === name || (isInside(path, name) && !rows.has(name))),
		),
	);
}
