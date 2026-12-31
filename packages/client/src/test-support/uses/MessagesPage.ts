// Marginalia, what a client and a coach wrote: src/modules/messages/client/History.tsx. "Show earlier messages" asks for more.
import { page } from "@shivaedev/client/ui/page.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { api } from "#test/uses/api/api.ts";

const NEWEST = 2;

export const MessagesPage = page("/messages", {
	queries: ({ limit }) => ({ messages: api.messages.history.query({ limit }) }),
	state: { limit: NEWEST },
	title: "Messages",
	view: (h, { limit, messages, set, title }) =>
		h.main(
			h.h1(title),
			...messages.map(({ body, id, sentAt }) => h.p.key(id).children(`${sentAt.toISOString().slice(0, 10)} ${body}`)),
			messages.length >= limit && Button(h, "Show earlier messages").on("click", set({ limit: limit + NEWEST })),
		),
	who: "signedIn",
});
