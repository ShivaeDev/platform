// Marginalia, a card on the body page: src/modules/body-photos/client/Section.tsx. Four sets and "Show all 6". A coach sees the same card about
// a client; in React `<ActingFor subject={clientId}>` around it does that. Here each part is told whose photos they are.
import { Schema } from "effect";
import { page } from "@shivaedev/client/ui/page.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { Card } from "@shivaedev/kit/Card.ts";
import { Dialog } from "@shivaedev/kit/Dialog.ts";
import { List } from "@shivaedev/kit/List.ts";
import { ListRow } from "@shivaedev/kit/ListRow.ts";
import { api } from "#test/uses/api/api.ts";

const NEWEST = 4;
const PICTURE = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";

const PhotoSets = part("PhotoSets", {
	props: { person: Schema.String },
	queries: ({ person }) => ({ sets: api.bodyPhotos.of(person).sets.query() }),
	state: { all: false },
	view: (h, { all, person, set, sets }) =>
		List(h).children(
			...(all ? sets : sets.slice(0, NEWEST)).map(({ day, id }) =>
				Dialog(h, `Photos of ${day}`, { button: ListRow(h, day).key(id) }, () => [
					h.p(`The photos of ${id}`),
					Button(h, `Remove ${day}`, {
						runs: send(
							api.bodyPhotos.of(person).remove,
							{ id },
							{
								says: (removed) => ({
									action: { label: "Undo", runs: send(api.bodyPhotos.of(person).restore, removed) },
									message: `Removed ${day}`,
								}),
							},
						),
					}),
				]),
			),
			!all && sets.length > NEWEST && Button(h, `Show all ${sets.length}`).on("click", set({ all: true })),
		),
});

export const BodyPage = page("/body", {
	title: "Body",
	view: (h, { session, title }) =>
		h.main(
			h.h1(title),
			Card(h, "Photos").children(
				h.img.attrs({ alt: "The newest", src: PICTURE }),
				h.div.attrs({ "aria-label": "The one before", role: "img" }).style({ backgroundImage: `url("${PICTURE}")` }),
				PhotoSets(h, { person: session.user.id }),
			),
		),
	who: "signedIn",
});

const Newest = part("NewestPhotos", {
	props: { name: Schema.String, person: Schema.String },
	queries: ({ person }) => ({ sets: api.bodyPhotos.of(person).sets.query() }),
	view: (_, { name, person, sending, sets }) => [
		`${name}: ${sets[0]?.day ?? "no photos"}`,
		sending(api.bodyPhotos.of(person).remove) && ` ${name}'s are changing`,
	],
});

// The coach's clients in a list, and one of them opened below.
export const ClientsPage = page("/clients", {
	queries: () => ({ clients: api.coaching.clients.query() }),
	state: { opened: "cleo" },
	title: "Clients",
	view: (h, { clients, opened, set, title }) =>
		h.main(
			h.h1(title),
			h.ul.children(...clients.map(({ id, name }) => h.li.key(id).children(Newest(h, { key: id, name, person: id })))),
			clients.map(({ id, name }) =>
				Button(h, `Look at ${name}`)
					.key(id)
					.on("click", set({ opened: id })),
			),
			h.section.attr("aria-label", "Opened").children(h.h2(opened), PhotoSets(h, { person: opened })),
		),
	who: "signedIn",
});
