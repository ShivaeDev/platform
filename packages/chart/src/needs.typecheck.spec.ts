import { Schema } from "effect";
import type { View } from "effect/ui";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Chart } from "#Chart.ts";

const Message = UiSchema.TaggedEnum({ Told: {} });
class Ask extends Command.Service<Ask>()("Ask", { success: Message }) {}
const Author = Html.component({ message: Message, model: Schema.Null, name: "Author" }).make({
	init: ($) => $.set(null).run(Ask.make()),
	update: () => null,
	view: (h) => h.b("Me"),
});
type Same<A, B> = [A] extends [B] ? ([B] extends [A] ? true : false) : false;
declare const page: Html.H<never>;
const one = { label: "One", x: String };
const withDetails = Chart(page, [1], { ...one, details: () => Author(page, {}) }, ({ line }) => [line("One", (n) => n)]);
const without = Chart(page, [1], one, ({ line }) => [line("One", (n) => n)]);

// What the details need, the page needs, and a chart without them needs nothing.
export const needsAsk: Same<View.Requirements<typeof withDetails>, Ask> = true;
export const needsNothing: Same<View.Requirements<typeof without>, never> = true;
