// Both, add a film: src/modules/items/client/CatalogSearch.tsx. It searches when the typing rests, and each row says what came of adding it.
import { identity } from "effect";
import { page } from "@shivaedev/client/ui/page.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { rested } from "@shivaedev/client/ui/rested.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Dialog } from "@shivaedev/kit/Dialog.ts";
import { Input } from "@shivaedev/kit/Input.ts";
import { api } from "#test/uses/api/api.ts";

function saidOf({ alreadyListed }: { readonly alreadyListed: boolean }) {
	return alreadyListed ? ("Already in this list." as const) : ("Added." as const);
}

const Search = part("CatalogSearch", {
	queries: ({ typed }) => {
		const text = typed.trim();
		return { found: text.length < 2 ? null : rested(api.items.search.query({ text })) };
	},
	state: { added: identity<Readonly<Record<string, "Added." | "Already in this list.">>>({}), match: identity<string | null>(null), typed: "" },
	view: (h, { added, found, match, set, typed }) => [
		Input(h, "Search movies and series")
			.value(typed)
			.on("input", ({ value }) => set({ typed: value })),
		typed.trim().length === 1 && h.p("Type one more letter to search."),
		found !== null
			&& h.ul.attr("aria-label", "Found").children(
				...found.map(({ id, title }) =>
					h.li.key(id).children(
						title,
						added[id] === undefined
							? (["Add", "Add and say yes"] as const).map((words) =>
									Button(h, `${words}: ${title}`, {
										onDone: (answer) => set({ added: (before) => ({ ...before, [id]: saidOf(answer) }), match: answer.matched ? title : null }),
										runs: send(api.items.addFromCatalog, { catalogId: id, sayYes: words !== "Add" }),
									}).key(words),
								)
							: h.p(added[id]),
					),
				),
			),
		match !== null && Dialog(h, "It's a match", { onClose: set({ match: null }) }, () => h.p(match)),
	],
});

export const CatalogPage = page("/catalog", { title: "Add a film", view: (h, { title }) => h.main(h.h1(title), Search(h)), who: "signedIn" });
