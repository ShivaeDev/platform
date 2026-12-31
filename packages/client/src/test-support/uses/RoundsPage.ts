// Meander's CMS: an entry that leaves its list at once, where the save needs a changeset first, so one press runs two commands.
import { Effect } from "effect";
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { api } from "#test/uses/api/api.ts";

const removeEntry = Effect.fnUntraced(function* ({ id }: { readonly id: string }) {
	yield* api.changesets.create.run({ description: null });
	return yield* api.shopping.remove.run({ id });
});

export const RoundsPage = page("/rounds", {
	queries: () => ({ entries: api.shopping.list.query() }),
	title: "Entries",
	view: (h, { entries, sending, title }) =>
		h.main(
			h.h1(title),
			...entries
				.filter(({ id }) => !sending(removeEntry, { id }))
				.map(({ id, name }) => Button(h, `Drop ${name}`, { runs: send(removeEntry, { id }) }).key(id)),
		),
	who: "signedIn",
});
