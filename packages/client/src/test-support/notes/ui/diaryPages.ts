import { Schema } from "effect";
import { form } from "@shivaedev/form/ui/form.ts";
import { formFor } from "@shivaedev/form/ui/formFor.ts";
import type { NotesApi } from "#test/notes/ui/Api.ts";
import { NotesRoute } from "#test/notes/ui/Route.ts";
import { page } from "#ui/page.ts";
import { part } from "#ui/part.ts";

// A coach has a client's diary open beside their own, and in bob's also that of dora, who trains with him. Picking another client keeps the page.
export function diaryPages({ diary, me }: Pick<NotesApi, "diary" | "me">) {
	const Entries = part("Entries", {
		props: { label: Schema.String, of: Schema.optional(Schema.String) },
		queries: ({ of }) => ({ entries: (of === undefined ? diary.mine : diary.of(of)).entries.query() }),
		rejections: { NotYourClient: () => "You are not their coach." },
		view: (h, { entries, label }) => h.section.attr("aria-label", label).children(entries.map(({ title }) => title).join(", ")),
	});
	const SignedInAs = part("SignedInAs", {
		queries: () => ({ name: me.name.query() }),
		view: (h, { name }) => h.section.attr("aria-label", "Signed in as").children(name),
	});
	const NewEntry = form(diary.mine.write, (entry, { save }) => [entry.title("New entry"), save("Write it down")]);
	const NewEntryFor = formFor(
		(person) => diary.of(person).write,
		(entry, { save }) => [entry.title("New entry"), save("Write it down")],
	);
	return {
		Client: page("/clients/:name", {
			params: { name: Schema.String },
			state: { picked: "" },
			title: "Your clients",
			view: (h, { params, picked, set }) => {
				const name = picked === "" ? params.name : picked;
				const other = name === "bob" ? "dora" : "bob";
				return h.main(
					h.h1(name),
					h.button
						.attr("type", "button")
						.on("click", set({ picked: other }))
						.children(`Look at ${other}`),
					h.a.attr("href", NotesRoute.Diary.href()).children("Your diary"),
					h.section.attr("aria-label", "Beside your own").children(Entries(h, { label: "Your own" })),
					h.section.attr("aria-label", "Opened").children(Entries(h, { label: "Diary", of: name })),
					NewEntryFor(h, { person: name }),
					SignedInAs(h),
					name === "bob" && Entries(h, { label: "Dora's diary", of: "dora" }),
				);
			},
			who: "signedIn",
		}),
		Diary: page("/diary", {
			title: "Your diary",
			view: (h, { title }) => h.main(h.h1(title), Entries(h, { label: "Diary" }), NewEntry(h, {})),
			who: "signedIn",
		}),
	};
}
