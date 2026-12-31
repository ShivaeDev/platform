// Marginalia, a coach copies a training day to other clients: src/modules/training/client/DayCopySheet.tsx. Each row reads the plan of its
// client and writes for them. In React `<ActingFor subject={id}>` around the row does both; here `forSubject` binds the contract.
import { Schema } from "effect";
import { page } from "@shivaedev/client/ui/page.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { forSubject } from "@shivaedev/contract/forSubject.ts";
import { List } from "@shivaedev/kit/List.ts";
import { ListRow } from "@shivaedev/kit/ListRow.ts";
import { api } from "#test/uses/api/api.ts";

const CLIENTS = [
	{ id: "bob", name: "Bob" },
	{ id: "cleo", name: "Cleo" },
];

const ClientRow = part("ClientRow", {
	props: { client: Schema.Struct({ id: Schema.String, name: Schema.String }), day: Schema.String },
	queries: ({ client }) => ({ days: forSubject(api.training, client.id).plan.query() }),
	view: (h, { client, day, days }) => {
		const twin = days.find(({ name }) => name.toLowerCase() === day.toLowerCase());
		return ListRow(h, client.name, {
			hint: twin && `Replaces their ${twin.name}`,
			runs: send(forSubject(api.training, client.id).receiveDay, { name: day }, { says: ({ name }) => `${name} copied to ${client.name}.` }),
		});
	},
});

export const CopyDayPage = page("/copy-day", {
	title: "Copy Legs to",
	view: (h, { title }) =>
		h.main(h.h1(title), List(h, "Clients").children(...CLIENTS.map((client) => ClientRow(h, { client, day: "Legs", key: client.id })))),
	who: "signedIn",
});
