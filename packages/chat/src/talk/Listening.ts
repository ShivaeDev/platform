import { Schema } from "effect";
import { UiAtom } from "effect/ui";
import { Html } from "effect/ui/html";
import type { Told } from "#agent.ts";

type Talk = UiAtom.Shared<string, Told>;
const Conversations = UiAtom.family((talk: Talk) => talk.atom, { name: "Conversations" });

// Hands the conversation of an agent to the page that draws it, so what is drawn belongs to that page and can send its messages.
export const Listening = Html.component({
	message: Schema.Never,
	model: Schema.Null,
	name: "Listening",
	props: Schema.Struct({ talk: Schema.declare((value): value is Talk => typeof value === "object" || typeof value === "function") }),
	reads: { talk: { provider: Conversations, select: (_model: null, { talk }: { readonly talk: Talk }) => talk } },
}).make({
	init: () => null,
	parts: (p) => p.reads.talk,
	update: ($) => $.model,
});
