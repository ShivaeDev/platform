// Small parts for the ways in which reading and sending go wrong. `/fault/<name>` shows one, below a heading that has to survive it.
import { Effect, Schema } from "effect";
import { page } from "@shivaedev/client/ui/page.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { api } from "#test/uses/api/api.ts";
import { crashes } from "#test/uses/appVerbs.ts";

const Reads = part("Reads", {
	queries: ({ id }) => {
		crashes("queries");
		return { words: api.notes.get.query({ id }) };
	},
	rejections: {
		NoteLocked: ({ by }) => {
			crashes("rejections");
			return `${by} has locked it.`;
		},
	},
	state: { id: "a" },
	view: (h, { refresh, set, words }) => {
		crashes("view");
		return h.div(h.p(`It says ${words}`), Button(h, "Other").on("click", set({ id: "b" })), Button(h, "Again").on("click", refresh));
	},
});

const writeBoth = Effect.fnUntraced(function* ({ words }: { readonly words: string }) {
	yield* api.notes.write.run({ id: "a", words });
	return yield* api.notes.write.run({ id: "b", words });
});

const Rows = part("Rows", {
	queries: () => ({ notes: api.notes.list.query() }),
	rejections: {},
	view: (h, { notes, sending, set }) =>
		h.div(
			sending(writeBoth) && h.p("Writing both"),
			sending(api.notes.write) && h.p("Writing"),
			...notes.map(({ id, words }) =>
				h.p.key(id).children(
					words,
					...["one", "two"].map((next) =>
						Button(h, `${id} ${next}`, {
							onDone: () => {
								crashes("onDone");
								return set({});
							},
							runs: send(
								api.notes.write,
								{ id, words: next },
								{
									rejections: {
										NoteLocked: ({ by }) => {
											crashes("rejections");
											return `${by} has locked it.`;
										},
									},
									says: () => {
										crashes("says");
										return `Wrote ${next}`;
									},
								},
							),
						}),
					),
					Button(h, `Drop ${id}`, {
						runs: send(
							api.notes.remove,
							{ id },
							{
								says: () => ({
									action: {
										label: "Undo",
										runs: send(
											api.notes.write,
											{ id, words: "undone" },
											{ rejections: { NoteLocked: ({ by }) => `${by} has locked it.` }, says: "Back." },
										),
									},
									message: `Dropped ${id}`,
								}),
							},
						),
					}),
				),
			),
			Button(h, "Write both", { runs: send(writeBoth, { words: "both" }) }),
		),
});

const Starts = part("Starts", {
	queries: () => ({ notes: api.notes.list.query() }),
	starts: ({ notes }, before) => {
		crashes("starts");
		return notes.length !== before?.notes.length && send(api.notes.write, { id: "a", words: "started" });
	},
	view: (h, { notes }) => h.p(notes.map(({ words }) => words).join(", ")),
});

export const FaultPage = page("/fault/:which", {
	params: { which: Schema.String },
	title: "Fault",
	view: (h, { params: { which }, title }) =>
		h.main(h.h1(title), which === "reads" && Reads(h), which === "rows" && Rows(h), which === "starts" && Starts(h), h.p("The end")),
	who: "signedIn",
});
