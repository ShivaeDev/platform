// Meander's CMS, in the header: cms/src/client/components/ChangesetSwitcher.tsx, with DeleteDescriptorButton.tsx, which saves into the active
// changeset and makes one where there is none. Which one is active stays on the device, and one that was closed elsewhere is active no longer.
import { Effect } from "effect";
import * as Atom from "effect/reactivity/Atom";
import { UiAtom } from "effect/ui";
import { page } from "@shivaedev/client/ui/page.ts";
import { part } from "@shivaedev/client/ui/part.ts";
import { send } from "@shivaedev/client/ui/send.ts";
import { CheckIcon } from "@shivaedev/icon/CheckIcon.ts";
import { Button } from "@shivaedev/kit/Button.ts";
import { ButtonLink } from "@shivaedev/kit/ButtonLink.ts";
import { Menu } from "@shivaedev/kit/Menu.ts";
import { api } from "#test/uses/api/api.ts";

const activeAtom = Atom.keepAlive(Atom.make<string | null>(null));
const Active = UiAtom.share(activeAtom, { name: "ActiveChangeset" });

function startChangeset() {
	return Effect.tap(api.changesets.create.run({ description: null }), ({ id }) => Atom.set(activeAtom, id));
}

const Switcher = part("ChangesetSwitcher", {
	queries: () => ({ active: activeAtom, changesets: api.changesets.list.query() }),
	starts: ({ active, changesets }) => changesets.some(({ id, open }) => id === active && !open) && Active.set(null),
	view: (h, { active, changesets }) => {
		const open = changesets.filter((each) => each.open);
		return Menu(h, { button: Button(h, open.find(({ id }) => id === active)?.title ?? "No active changeset", { variant: "outline" }) }, [
			...open.map(({ id, title }) => Button(h, title, { icon: id === active && CheckIcon, runs: Active.set(id) })),
			active !== null && Button(h, "None", { runs: Active.set(null) }),
			h.hr,
			Button(h, "New changeset", { runs: send(startChangeset, {}) }),
			ButtonLink(h, "Manage changesets", { href: "/changesets" }),
		]);
	},
});

const deleteEntry = Effect.fnUntraced(function* ({ slug }: { readonly slug: string }) {
	const active = (yield* Atom.get(activeAtom)) ?? (yield* startChangeset()).id;
	return yield* api.changesets.deleteEntry.run({ changesetId: active, slug });
});

export const EntryPage = page("/content/:slug", {
	queries: ({ params: { slug } }) => ({ entry: api.descriptors.current.query({ slug }) }),
	title: "Entry",
	view: (h, { goTo, params: { slug } }) =>
		h.main(
			h.h1(slug),
			Switcher(h),
			Button(h, "Delete entry", {
				asks: { description: "You can undo this before publishing.", title: "Delete this entry?" },
				onDone: goTo("/changesets"),
				runs: send(deleteEntry, { slug }),
				variant: "destructive",
			}),
		),
	who: "signedIn",
});
