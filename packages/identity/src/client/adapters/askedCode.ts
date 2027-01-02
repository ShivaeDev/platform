import { Clock, Effect, Option, Schema } from "effect";
import { AskedCode } from "#mailedCode.ts";

const STORAGE_KEY = "@shivaedev/identity/asked-code";
const Stored = Schema.fromJsonString(AskedCode);
const read = Schema.decodeUnknownOption(Stored);
const write = Schema.encodeSync(Stored);

function storage<A>(run: (store: Storage) => A) {
	return Effect.option(Effect.try(() => run(globalThis.localStorage)));
}

// A phone may close the page while its owner looks for the code in their mail. This lets the page go on where it was. A page that stays open
// has what it asked for itself, so it needs none of this, and a browser that keeps nothing still signs people in.
export const askedCode = {
	forget: Effect.asVoid(storage((store) => store.removeItem(STORAGE_KEY))),
	read: Effect.gen(function* () {
		const asked = Option.flatMap(yield* storage((store) => store.getItem(STORAGE_KEY)), read);
		const now = yield* Clock.currentTimeMillis;
		const open = Option.filter(asked, ({ until }) => until > now);
		if (Option.isNone(open)) {
			// The next person at this computer need not find the address.
			yield* storage((store) => store.removeItem(STORAGE_KEY));
		}
		return open;
	}),
	remember: (asked: AskedCode) => Effect.asVoid(storage((store) => store.setItem(STORAGE_KEY, write(asked)))),
};
