import { Effect } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRef from "effect/reactivity/AtomRef";
import { runningCommands } from "#runningCommands.ts";

export interface NewerPage {
	readonly by: "download" | "install" | "reload" | "restart" | "store" | "testFlight";
	readonly hostIsAhead: boolean;
	readonly take: Effect.Effect<void, unknown>;
	readonly version: string;
}

// It belongs to the page and not to one client: in a browser the client's connection finds it, in an installed app the phone does.
const found = AtomRef.make<NewerPage | undefined>(undefined);

export const newerPage: Atom.Atom<NewerPage | undefined> = Atom.readable((get) => {
	get.addFinalizer(found.subscribe((page) => get.setSelf(page)));
	return found.value;
});

export function newerPageNow(): NewerPage | undefined {
	return found.value;
}

export function findNewerPage(page: NewerPage | undefined): void {
	found.set(page);
}

const taking = Atom.fn<void>()((_, get) => get.registry.get(newerPage)?.take ?? Effect.void);

// It waits while a command has no answer, because a page that ends then never tells the person whether the command worked. Every notice and
// screen that offers the newer page shares it, so one that goes does not interrupt what another began.
export const takeNewerPage: Atom.AtomResultFn<void, void, unknown> = Atom.writable(
	(get) => {
		const taken = get(taking);
		return get(runningCommands) ? AsyncResult.waiting(taken) : taken;
	},
	(context, value) => {
		if (value === Atom.Reset || (value !== Atom.Interrupt && !context.get(runningCommands))) {
			context.set(taking, value);
		}
	},
);
