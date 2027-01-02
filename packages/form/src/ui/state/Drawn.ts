import type { Says } from "@shivaedev/client/ui/says.ts";
import type { Values } from "#ui/schema/Plan.ts";
import type { Money } from "#ui/types/Money.ts";

interface Offer {
	readonly among: readonly unknown[];
	readonly must: boolean;
}

// What the form's view drew last. A view decides by itself which fields it shows, so the form learns it only by drawing.
export interface Drawn {
	readonly files: Map<string, boolean>;
	readonly moneys: Map<string, Money>;
	readonly names: Map<string, string>;
	readonly offers: Map<string, Offer>;
	readonly reads: Map<string, (value: unknown) => string>;
	readonly said: Set<string>;
	savesItself: boolean;
	says?: Says<unknown> | undefined;
	sendsMore: boolean;
}

export function nothingDrawn(): Drawn {
	return {
		files: new Map(),
		moneys: new Map(),
		names: new Map(),
		offers: new Map(),
		reads: new Map(),
		said: new Set(),
		savesItself: false,
		sendsMore: false,
	};
}

export function forgetDrawn(drawn: Drawn) {
	drawn.moneys.clear();
	drawn.names.clear();
	drawn.offers.clear();
	drawn.reads.clear();
	drawn.said.clear();
	drawn.savesItself = false;
	drawn.sendsMore = false;
}

export function isInside(path: string, name: string): boolean {
	return path === name || path.startsWith(`${name}.`);
}

// What somebody typed into a field that has left the screen since is not theirs to send any more.
export function onScreen({ names }: Drawn, byHand: readonly string[], typed: Values): Values {
	return Object.fromEntries(
		Object.entries(typed).filter(([path]) => !byHand.includes(path) || [...names.keys()].some((name) => isInside(path, name))),
	);
}
