// Marginalia, the assistant's list: src/modules/assistant/client/Recent.tsx. "Show older chats" asks for more and keeps what is there.
import { page } from "@shivaedev/client/ui/page.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { api } from "#test/uses/api/api.ts";

const NEWEST = 20;

export const ChatsPage = page("/chats", {
	queries: ({ limit }) => ({ chats: api.assistant.conversations.query({ limit }) }),
	state: { limit: NEWEST },
	title: "Assistant",
	view: (h, { chats, refreshing, set, title }) =>
		h.main(
			h.h1(title),
			h.ul.attr("aria-label", "Chats").children(...chats.map((chat) => h.li.key(chat.id).children(chat.title))),
			chats.length % NEWEST === 0
				&& Button(h, "Show older chats", { disabled: refreshing, variant: "ghost" }).on("click", set({ limit: chats.length + NEWEST })),
		),
	who: "signedIn",
});
