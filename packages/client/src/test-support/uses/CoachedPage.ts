// Marginalia, a coach goes from one client to the next: src/client/coaching. The page remembers who is picked and hands it to a part.
import { Schema } from "effect";
import { page } from "@shivaedev/client/ui/page.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { forSubject } from "@shivaedev/contract/forSubject.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { api } from "#test/uses/api/api.ts";

const Notes = part("ClientNotes", {
	props: { clientId: Schema.String },
	queries: ({ clientId }) => ({ notes: api.clients.notes.query({ clientId }) }),
	view: (h, { clientId, coming, notes }) => {
		const write = forSubject(api.clients.write, clientId);
		return h.section(
			h.h2(`Notes about ${clientId}`),
			...[...notes, ...coming(write).map(({ note }) => note)].map((note) => h.p(note)),
			Button(h, "Write", { runs: send(write, { note: "Slept 8 hours" }) }),
		);
	},
});

export const CoachedPage = page("/coached", {
	state: { clientId: "ada" },
	title: "Clients",
	view: (h, { clientId, set, title }) => h.main(h.h1(title), Button(h, "Bob").on("click", set({ clientId: "bob" })), Notes(h, { clientId })),
	who: "signedIn",
});
