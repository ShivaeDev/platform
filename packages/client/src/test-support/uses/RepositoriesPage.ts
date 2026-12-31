// Tally: src/client/repositories/List.tsx, Switch.tsx and useSwitching.ts. The switch moves at once and back when GitHub refuses, and the row
// says why, because a notice in the corner would not say which repository it was.
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Switch } from "@shivaedev/kit/Switch.ts";
import { api } from "#test/uses/api/api.ts";

export const RepositoriesPage = page("/repositories", {
	queries: () => ({ repositories: api.repositories.list.query() }),
	title: "Repositories",
	view: (h, { repositories, title }) =>
		h.main(
			h.h1(title),
			h.ul.attr("aria-label", "Repositories").children(
				...repositories.map(({ enabled, id, name }) =>
					h.li.key(id).children(
						Switch(h, name, {
							runs: (on) => send(api.repositories.switchOn, { id, on }),
						}).checked(enabled),
					),
				),
			),
		),
	who: "signedIn",
});
