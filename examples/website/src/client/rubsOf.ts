import type { Rub } from "#client/rubsOn.ts";
import type { State } from "#client/state.ts";
import type { Wear } from "#client/worn.ts";

type Page = Pick<typeof State.Type, "openedAt" | "passes" | "rubs">;

// The keys of this window's own rubs start with the time when it was opened.
export function isTheirs({ openedAt }: Pick<Page, "openedAt">) {
	return ({ key, rubbedAt }: Rub) => rubbedAt.epochMilliseconds > openedAt && !key.startsWith(`${openedAt}`);
}

// This window's own passes are ahead of what the server has of them.
export function rubsOf({ openedAt, passes, rubs }: Page) {
	const plays = isTheirs({ openedAt });
	return ({ id }: { readonly id: number }): readonly Wear[] => {
		const own = passes.filter(({ over }) => over.has(id)).map((pass) => ({ ...pass, isNew: false }));
		const saves = (rubs.get(id) ?? []).filter(({ key }) => own.every((pass) => pass.key !== key));
		return [...saves.map((rub) => ({ ...rub, isNew: plays(rub) })), ...own];
	};
}
