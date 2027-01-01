// Both, adding to the shopping list: src/modules/shopping/client/AddEntry.tsx, useAdding.ts, ComingEntry.tsx and Again.tsx. Each name stands in the
// list from the press on and the field is empty for the next one, so a whole list is typed over the slow network of a supermarket. A name that was
// not saved goes back into the field, unless the next one stands there.
import { Effect } from "effect";
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Input } from "@shivaedev/kit/Input.ts";
import { api } from "#test/uses/api/api.ts";

// Marginalia, a drink: src/modules/water/client/commands.ts. What is sent is made at the press, such as its id and its time.
function addAgain({ name }: { readonly name: string }) {
	return Effect.sync(() => send(api.shopping.add, { name }));
}

export const AddingPage = page("/adding", {
	queries: () => ({ again: api.shopping.again.query(), entries: api.shopping.list.query() }),
	state: { typed: "" },
	title: "Shopping",
	view: (h, { again, coming, entries, sending, set, title, typed }) => {
		const name = typed.trim();
		const added = coming(api.shopping.add).map((each) => each.name);
		return h.main(
			h.h1(title),
			h.ul
				.attr("aria-label", "To buy")
				.children(
					...entries.map((entry) => h.li.key(entry.id).children(entry.name)),
					...added.map((each) => h.li.class("opacity-60").children(each)),
				),
			...again
				.filter((each) => !added.includes(each))
				.map((each) => Button(h, `Add ${each}`, { runs: send(addAgain, { name: each }) }).key(`again ${each}`)),
			h.form.children(
				Input(h, "Add to the list")
					.value(sending(api.shopping.add, { name }) ? "" : typed)
					.on("input", ({ value }) => set({ typed: value })),
				Button(h, "Add", {
					disabled: name === "",
					onDone: set({ typed: (now) => (now.trim() === name ? "" : now) }),
					runs: send(api.shopping.add, { name }),
				})
					.key(name)
					.attr("type", "submit"),
			),
		);
	},
	who: "signedIn",
});
