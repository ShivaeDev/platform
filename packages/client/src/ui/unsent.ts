import { type Effect, Equal } from "effect";
import type { Sending } from "#ui/Sending.ts";

export interface Sender {
	gone: boolean;
	// Tells in the corner what the control was to show.
	unheard?: Effect.Effect<void>;
}

export interface Unsent {
	readonly sender: Sender;
	readonly sending: Sending;
}

export function isSame(one: Sending, other: Sending): boolean {
	return one.command === other.command && Equal.equals(one.input, other.input) && one.leadsTo?.() === other.leadsTo?.();
}

export function isAboutTheSame(one: Sending, other: Sending): boolean {
	return one.command === other.command && one.about !== undefined && one.about === other.about;
}

export function isSettledBy(refused: Sending, later: Sending): boolean {
	return isSame(refused, later) || isAboutTheSame(refused, later) || (later.inputOf !== undefined && refused.command === later.command);
}

// What another try may bring through, by the notice that offers it. A tunnel stops everything that somebody does in it for the same reason, so
// all of it shares one notice and one second try.
export function unsentOnes() {
	const kept = new Map<string, readonly Unsent[]>();
	return {
		add: (id: string, unsent: Unsent) => {
			kept.set(id, [...(kept.get(id) ?? []).filter((each) => !isSame(each.sending, unsent.sending)), unsent]);
		},
		clear: (id: string) => kept.delete(id),
		forget: (which: (sending: Sending) => boolean): readonly string[] => {
			const empty: string[] = [];
			for (const [id, all] of kept) {
				const left = all.filter(({ sending }) => !which(sending));
				if (left.length === 0) {
					kept.delete(id);
					empty.push(id);
				} else {
					kept.set(id, left);
				}
			}
			return empty;
		},
		in: (id: string) => kept.get(id) ?? [],
	};
}
