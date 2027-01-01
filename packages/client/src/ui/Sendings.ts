import { Predicate } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import { covers } from "#ui/covers.ts";
import { type AnySendable, idOf } from "#ui/Sendable.ts";
import type { OnItsWay } from "#ui/Sending.ts";
import { sentNow } from "#ui/sentNow.ts";

export type IsSending = <TInput>(command: AnySendable<TInput>, input?: Partial<TInput>) => boolean;
type Rows<TInput> = TInput extends { readonly id: infer I } ? readonly { readonly id: I }[] : "the command takes no id to tell its rows by";
export type Coming = <TInput>(command: AnySendable<TInput>, shown?: Rows<TInput>) => readonly TInput[];

function idIn(value: unknown) {
	return Predicate.hasProperty(value, "id") ? value.id : undefined;
}

function sameInputs(one: readonly OnItsWay[], other: readonly OnItsWay[]) {
	return one.length === other.length && one.every((sent, at) => sent === other[at]);
}

// What one view asks about the commands on their way. It remembers what it answered the last drawing, so the view is drawn again only when one
// of these answers changes: hundreds of rows may ask, and a command concerns one.
export class Sendings {
	#asked: (() => boolean)[] = [];
	readonly #sent: () => readonly OnItsWay[];

	constructor(sent: () => readonly OnItsWay[]) {
		this.#sent = sent;
	}

	#of(command: AnySendable<never>) {
		return this.#sent().filter((each) => each.command === idOf(command));
	}

	// What was added is in the list as soon as its own query has it, and on its way until every query has.
	readonly coming: Coming = <TInput>(command: AnySendable<TInput>, shown: readonly unknown[] | string = []) => {
		const now = this.#of(command);
		this.#asked.push(() => sameInputs(this.#of(command), now));
		const there = new Set(Array.from(shown, idIn));
		return now.filter(({ input }) => idIn(input) === undefined || !there.has(idIn(input))).map(({ input }) => trusted<TInput>(input));
	};

	readonly sending: IsSending = (command, asked = {}) => {
		const is = () => this.#of(command).some(({ input }) => covers(input, asked));
		const now = is();
		this.#asked.push(() => is() === now);
		return now;
	};

	drawsAnew() {
		this.#asked = [];
		return this;
	}

	staysTrue() {
		return this.#asked.every((isTrue) => isTrue());
	}
}

export const SendingsOf = UiAtom.family(
	Atom.family((_view: string) =>
		Atom.readable((get) => {
			get(sentNow);
			return new Sendings(() => get.registry.get(sentNow));
		}).pipe(
			Atom.withEquality<Sendings>((before) => before.staysTrue()),
			Atom.setIdleTTL(0),
		),
	),
	{ name: "Sendings" },
);
