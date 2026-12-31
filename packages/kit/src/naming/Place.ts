import { findLike } from "#naming/findLike.ts";
import { findOpened, openedAmong } from "#naming/findOpened.ts";
import { findSame } from "#naming/findSame.ts";
import type { Drawn } from "#naming/Known.ts";
import { lookAndSaid, lookOf, Memory } from "#naming/Memory.ts";
import type { Name, Traits } from "#naming/Name.ts";

class Named implements Name {
	readonly #drawn: Drawn;
	readonly #home: Place;

	constructor(home: Place, drawn: Drawn) {
		this.#drawn = drawn;
		this.#home = home;
	}

	opens(open: boolean) {
		this.#home.opens(this.#drawn, open);
	}

	get place() {
		return `${this.#home.at}/${this.#drawn.traits.kind} ${this.text}`;
	}

	get text() {
		return this.#home.knownAs(this.#drawn);
	}
}

// Names the controls of one place, so that each keeps its name when others come, go or change their words.
export class Place {
	readonly at: string;
	readonly #memory = new Memory();
	#last: readonly Drawn[] = [];
	#waiting: Drawn[] = [];

	constructor(at: string) {
		this.at = at;
	}

	add(traits: Traits): Name {
		if (this.#waiting.length === 0) {
			this.#memory.turn += 1;
		}
		const drawn: Drawn = { crowded: false, found: undefined, traits };
		this.#waiting.push(drawn);
		return new Named(this, drawn);
	}

	// All controls of a drawing are known when Effect reads the first name. Those that did not change find themselves first, so what is left
	// changed its words, is new or is gone.
	#settle(drawn: readonly Drawn[]) {
		this.#waiting = [];
		this.#last = drawn;
		findOpened(drawn, this.#memory);
		findSame(drawn, this.#memory, lookAndSaid);
		findSame(drawn, this.#memory, lookOf);
		findLike(drawn, this.#memory);
		for (const [at, { found, traits }] of drawn.entries()) {
			if (found === undefined) {
				continue;
			}
			this.#memory.changes(found, traits);
			found.after = drawn[at - 1]?.found;
			found.before = drawn[at + 1]?.found;
		}
	}

	#find(drawn: Drawn) {
		this.#settle(this.#waiting);
		return drawn.found ?? this.#memory.makes(drawn.traits);
	}

	knownAs(drawn: Drawn) {
		const known = drawn.found ?? this.#find(drawn);
		known.read = Math.max(known.read, this.#memory.turn);
		return known.text;
	}

	opens({ found, traits }: Drawn, open: boolean) {
		const hasRecord = traits.kind === "panel" && traits.about !== "";
		if (found !== undefined) {
			found.opened = open && !hasRecord && traits.inside !== undefined ? (found.opened ?? openedAmong(this.#last, found)) : undefined;
		}
	}
}
