import { identity } from "effect";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import { inboxOf } from "@shivaedev/client/adapters/inbox.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { tell } from "@shivaedev/client/ui/tell.ts";
import { Input } from "@shivaedev/kit/Input.ts";
import { api } from "#test/uses/api/api.ts";

function notes() {
	return { notes: api.notes.list.query() };
}

export const SeenStarts = part("SeenStarts", {
	queries: notes,
	starts: () => send(api.items.markSeen, { itemId: "a" }, { silent: true }),
	view: (h, { notes: all }) => h.p(`${all.length} notes`),
});

export const LeavesStarts = part("LeavesStarts", {
	queries: notes,
	starts: ({ goTo, notes: all }) => all.length === 0 && goTo("/shopping"),
	view: (h, { notes: all }) => h.p(`${all.length} notes`),
});

export const ToldStarts = part("ToldStarts", {
	queries: notes,
	starts: ({ notes: all, set }, before) =>
		all.filter(({ id }) => before?.notes.some((each) => each.id === id) !== true).map(({ id }) => set({ told: (now) => [...now, id] })),
	state: { told: identity<readonly string[]>([]) },
	view: (h, { told }) => h.p(`News: ${told.join(", ")}`),
});

export const NewsStarts = part("NewsStarts", {
	queries: notes,
	starts: ({ notes: all }) => all.length > 2 && all.map(({ id, words }) => tell(id, { message: words })),
	view: (h, { notes: all }) => h.p(`${all.length} notes`),
});

export const HearsEarly = part("HearsEarly", {
	state: { heard: "nothing" },
	view: (h, { heard, set }) => {
		if (heard === "nothing") {
			inboxOf(h)?.tells(set({ heard: "what came early" }));
		}
		return h.p(`Heard ${heard}`);
	},
});

export const Counted = part("Counted", {
	queries: () => ({
		count: Atom.map(
			api.notes.list.query(),
			AsyncResult.map((all) => all.length),
		),
	}),
	state: { typed: "" },
	view: (h, { count, set, typed }) => [
		h.p(`${count} notes`),
		Input(h, "Words")
			.value(typed)
			.on("input", ({ value }) => set({ typed: value })),
	],
});
