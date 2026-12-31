// A page that everybody may open, on which a visitor sends something. No app has this one: it shows what a visitor leaves behind.
import { page } from "@shivaedev/client/ui/page.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { api } from "#test/uses/api/api.ts";

export const HelloPage = page("/hello", {
	queries: () => ({ guests: api.hello.guests.query() }),
	title: "Hello",
	view: (h, { guests, sending, title }) =>
		h.main(
			h.h1(title),
			h.p(`${guests} guests`),
			Button(h, sending(api.hello.join) ? "Joining…" : "Join", { runs: send(api.hello.join, { code: "ada-only" }) }),
		),
	who: "anybody",
});
