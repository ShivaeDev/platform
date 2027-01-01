import { Schema } from "effect";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { api } from "#test/uses/api/api.ts";

function notes() {
	return { notes: api.notes.list.query() };
}

function rates(stars: number) {
	const about = { about: "a" };
	return send(
		api.notes.write,
		{ id: "a", words: `${stars}` },
		{
			...about,
			says: () => ({
				action: { label: `Undo ${stars}`, runs: send(api.notes.write, { id: "a", words: "none" }, about) },
				message: `Rated ${stars}`,
			}),
		},
	);
}

export const Stars = part("Stars", {
	view: (h) => h.div([1, 2, 3].map((n) => Button(h, `${n} stars`, { runs: rates(n) }).key(`${n}`))),
});

function first({ ids: [found] }: { readonly ids: readonly { readonly id: string }[] }) {
	if (found === undefined) {
		throw new Error("There is none");
	}
	return api.notes.remove.run({ id: found.id });
}
export const Throws = part("Throws", {
	view: (h) => Button(h, "Remove the first", { runs: send(first, { ids: [] }) }),
});

export const Fresh = part("Fresh", {
	queries: notes,
	view: (h, { notes: all, sending }) =>
		h.div(
			h.p(`${all.length} notes`),
			sending(api.notes.write) && h.p("Adding"),
			Button(h, "Add", { runs: send(api.notes.write, { id: crypto.randomUUID(), words: "new" }) }),
		),
});

export const RowOf = part("RowOf", {
	props: { id: Schema.String },
	state: { open: false },
	view: (h, { id, open, set }) => h.li(id, Button(h, `Open ${id}`).on("click", set({ open: true })), open && "opened"),
});
