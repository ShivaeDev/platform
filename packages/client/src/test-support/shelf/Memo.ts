import { Effect, Option, Schema } from "effect";
import { KeyValueStore } from "effect/persistence";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

const Message = UiSchema.TaggedEnum({ Pressed: {}, Read: { words: Schema.String } });
const store = Effect.map(Effect.serviceOption(KeyValueStore.KeyValueStore), Option.getOrThrow);

const Read = Command.make("Memo.read", {}, () =>
	Effect.map(Effect.orDie(Effect.flatMap(store, (kept) => kept.get("memo"))), (words) => Message.Read({ words: words ?? "nothing" })),
);
const Keep = Command.make("Memo.keep", {}, () =>
	Effect.as(Effect.orDie(Effect.flatMap(store, (kept) => kept.set("memo", "buy tea"))), Message.Read({ words: "buy tea" })),
);

// A part of a package that knows only Effect, and asks for Effect's own store to keep something for the person.
export const Memo = Html.component({ message: Message, model: Schema.Struct({ words: Schema.String }), name: "Memo" }).make({
	init: ($) => $.set({ words: "" }).run(Read.make({})),
	update: ($, message) => (message._tag === "Read" ? $.set({ words: message.words }) : $.evolve({}).run(Keep.make({}))),
	view: (h, { words }) => h.div(h.p(`Kept: ${words}`), h.button.on("click", Message.Pressed()).children("Keep the memo")),
});
