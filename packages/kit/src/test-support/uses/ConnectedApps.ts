// Marginalia, client/settings/{AppRow,AppSheet}.tsx. Each app that sends readings, how fresh they are, and what they were.
import type { Html } from "effect/ui/html";
import { Ago } from "#Ago.ts";
import { Dialog } from "#Dialog.ts";
import { Facts } from "#Facts.ts";
import { List } from "#List.ts";
import { ListRow } from "#ListRow.ts";

interface App {
	readonly freshAt: Date | null;
	readonly headline: string;
	readonly name: string;
}

export function ConnectedApps<M>(h: Html.H<M>, apps: readonly App[]) {
	return List(h, "Connected apps").children(
		...apps.map(({ freshAt, headline, name }) =>
			Dialog(h, name, { button: ListRow(h, name, { hint: headline, value: freshAt && Ago(h, freshAt) }) }, () =>
				Facts(h, freshAt === null ? [] : [["Synced", Ago(h, freshAt)]]),
			),
		),
	);
}
