// Both, shopping list: src/modules/shopping/client/EntryRow.tsx and Page.tsx. The row says its own failures; removing offers Undo.
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { XIcon } from "@shivaedev/icon/XIcon.ts";
import { Checkbox } from "@shivaedev/kit/Checkbox.ts";
import { IconButton } from "@shivaedev/kit/IconButton.ts";
import { api } from "#test/uses/api/api.ts";

export const ShoppingPage = page("/shopping", {
	queries: () => ({ entries: api.shopping.list.query() }),
	title: "Shopping",
	view: (h, { entries, sending, title }) =>
		h.main(
			h.h1(title),
			h.ul.attr("aria-label", "To buy").children(
				...entries
					.filter(({ id }) => !sending(api.shopping.remove, { id }))
					.map(({ addedBy, id, inBasket, name }) =>
						h.li.key(id).children(
							Checkbox(h, name, {
								hint: addedBy,
								runs: (ticked) => send(api.shopping.tick, { id, inBasket: ticked }),
							}).checked(inBasket),
							!inBasket
								&& IconButton(h, `Remove ${name}`, {
									icon: XIcon,
									runs: send(api.shopping.remove, { id }, { says: "Removed." }),
								}),
						),
					),
			),
		),
	who: "signedIn",
});
