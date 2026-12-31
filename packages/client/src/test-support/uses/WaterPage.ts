// Marginalia, water: src/modules/water/client/useActions.ts and Bottles.tsx. "Opened Steel" offers Undo, which puts back the bottle as it was.
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { List } from "@shivaedev/kit/List.ts";
import { ListRow } from "@shivaedev/kit/ListRow.ts";
import { api } from "#test/uses/api/api.ts";
import type { Bottle } from "#test/uses/records.ts";

function changes(bottle: Bottle, change: Partial<Bottle>, said: string) {
	const undo = send(api.water.changeBottle, bottle, { says: "Undone." });
	return send(
		api.water.changeBottle,
		{ ...bottle, ...change },
		{ says: () => ({ action: { label: "Undo", runs: undo }, message: `${said} ${bottle.name}` }) },
	);
}

export const WaterPage = page("/water", {
	queries: () => ({ bottles: api.water.bottles.query() }),
	title: "Water",
	view: (h, { bottles, title }) =>
		h.main(
			h.h1(title),
			List(h, "Bottles").children(
				...bottles.map((bottle) =>
					bottle.openedAt === null
						? ListRow(h, `Open ${bottle.name}`, { runs: changes(bottle, { openedAt: "2026-12-31" }, "Opened") })
						: ListRow(h, `Empty ${bottle.name}`, { runs: changes(bottle, { openedAt: null }, "Emptied") }),
				),
			),
		),
	who: "signedIn",
});
