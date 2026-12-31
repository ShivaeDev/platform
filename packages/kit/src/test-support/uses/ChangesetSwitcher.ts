// Meander, cms/src/client/components/ChangesetSwitcher.tsx. A menu that says which one is active, makes a new one and leads to a page.
import type { Html } from "effect/ui/html";
import { CheckIcon } from "@shivaedev/icon/CheckIcon.ts";
import { GitBranchIcon } from "@shivaedev/icon/GitBranchIcon.ts";
import { PlusIcon } from "@shivaedev/icon/PlusIcon.ts";
import { Button } from "#Button.ts";
import { ButtonLink } from "#ButtonLink.ts";
import { Menu } from "#Menu.ts";

interface Switcher<M> {
	readonly active: string | null;
	readonly creating: boolean;
	readonly onCreate: M;
	readonly onPick: (id: string | null) => M;
	readonly targets: readonly { readonly id: string; readonly title: string }[];
}

export function ChangesetSwitcher<M>(h: Html.H<M>, { active, creating, onCreate, onPick, targets }: Switcher<M>) {
	const current = targets.find(({ id }) => id === active);
	const button = Button(h, current?.title ?? "No active changeset", { icon: GitBranchIcon, size: "sm", variant: "outline" });
	return Menu(h, { button }, [
		targets.map(({ id, title }) => Button(h, title, { icon: id === active ? CheckIcon : undefined }).on("click", onPick(id))),
		targets.length === 0 && Button(h, "No open changesets", { disabled: true }),
		current !== undefined && Button(h, "Clear active changeset").on("click", onPick(null)),
		h.hr,
		Button(h, creating ? "Creating…" : "New changeset", { disabled: creating, icon: PlusIcon }).on("click", onCreate),
		ButtonLink(h, "Manage changesets", { href: "/changesets" }),
	]);
}
