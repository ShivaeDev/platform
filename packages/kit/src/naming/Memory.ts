import type { Drawn, Known } from "#naming/Known.ts";
import type { Traits } from "#naming/Name.ts";

export function lookOf({ about, kind, words }: Traits) {
	return [kind, words, about].join("\n");
}

export function lookAndSaid(traits: Traits) {
	return `${lookOf(traits)}\n${traits.said}`;
}

function nameFor({ about, kind, words }: Traits) {
	const said = [words, about.trim()].filter((each) => each !== "").join(" ");
	return said.trim() || kind;
}

// The controls that stand in one place of a page, or stood there. Each turn is one drawing, and gives every control to one name.
export class Memory {
	readonly #byLook = new Map<string, Known[]>();
	readonly #known: Known[] = [];
	readonly #names = new Set<string>();
	turn = 0;

	// Those that look the same in all but what is said about them.
	alike(traits: Traits) {
		const look = lookOf(traits);
		const found = this.#byLook.get(look) ?? [];
		this.#byLook.set(look, found);
		return found;
	}

	changes(known: Known, traits: Traits) {
		if (lookOf(known.traits) !== lookOf(traits)) {
			const looked = this.alike(known.traits);
			looked.splice(looked.indexOf(known), 1);
			this.alike(traits).push(known);
		}
		known.traits = traits;
	}

	isFree(known: Known) {
		return known.turn !== this.turn;
	}

	free() {
		return this.#known.filter((known) => this.isFree(known));
	}

	stoodLast({ read }: Known) {
		return read >= this.turn - 1;
	}

	gives(known: Known, drawn: Drawn) {
		known.turn = this.turn;
		drawn.found = known;
	}

	makes(traits: Traits): Known {
		const base = nameFor(traits);
		let text = base;
		for (let count = Math.max(1, this.alike(traits).length); this.#names.has(`${traits.kind} ${text}`); count += 1) {
			text = `${base}.${count}`;
		}
		this.#names.add(`${traits.kind} ${text}`);
		const made: Known = {
			after: undefined,
			before: undefined,
			id: this.#known.length,
			opened: undefined,
			read: 0,
			text,
			traits,
			turn: this.turn,
		};
		this.#known.push(made);
		this.alike(traits).push(made);
		return made;
	}
}
