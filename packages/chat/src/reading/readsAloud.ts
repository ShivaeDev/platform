import { Effect, Schema, Stream } from "effect";
import { Component, Mount } from "effect/ui";
import { freshIn } from "#reading/freshIn.ts";
import { wordsIn } from "#reading/wordsIn.ts";

// A row is drawn a moment after it is there, and a screen reader that gets the words at once with another change leaves them out.
const DRAWN = "150 millis";
const HEARD = "5 seconds";

function words(node: HTMLElement, name: string, id: string) {
	const said = node.closest(".chat")?.querySelector(`[data-key="${CSS.escape(id)}"] .chat-said`);
	return said ? `${name}: ${wordsIn(said)}` : `New message from ${name}`;
}

// Says to a screen reader what the other side said, once it has said all of it. The messages themselves are no live region, because one that grows
// would be read word by word, and one that somebody scrolls to would be read as if it were new.
export const readsAloud = Mount.make(
	"ReadsAloud",
	{
		args: { ids: Schema.Array(Schema.String), mine: Schema.NullOr(Schema.String), name: Schema.String, quiet: Schema.Boolean, waits: Schema.Boolean },
	},
	(node: HTMLElement, first, changes) => {
		let known = first.ids;
		return changes.pipe(
			Stream.filter(({ waits }) => !waits),
			Stream.map(({ ids, mine, name, quiet }) => {
				const fresh = quiet ? [] : freshIn(known, ids);
				known = ids;
				return { fresh: fresh.slice(fresh.lastIndexOf(mine ?? "") + 1), isSent: mine !== null && fresh.at(-1) === mine, name };
			}),
			Stream.filter(({ fresh, isSent }) => isSent || fresh.length > 0),
			Stream.switchMap((next) =>
				Stream.fromEffect(
					Effect.gen(function* () {
						yield* Effect.sleep(DRAWN);
						node.textContent = next.isSent ? "Sent" : next.fresh.map((id) => words(node, next.name, id)).join("\n");
						yield* Effect.sleep(HEARD);
						node.textContent = "";
					}),
				),
			),
			Stream.runDrain,
			Effect.as(Component.noop),
		);
	},
);
