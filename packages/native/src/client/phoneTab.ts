import type { ReactNode } from "react";

export interface Tab<TId extends string = string> {
	// A number, or a mark without one.
	readonly badge?: number | boolean | undefined;
	// The phone draws the <svg> that this renders, in its own colors.
	readonly icon: ReactNode;
	readonly id: TId;
	readonly title: string;
}

export interface PhoneTab {
	readonly badge?: string;
	readonly icon?: string;
	readonly id: string;
	readonly marked?: true;
	readonly title: string;
}

function badgeOf(badge: Tab["badge"]): Pick<PhoneTab, "badge" | "marked"> {
	if (badge === true) {
		return { marked: true };
	}
	return typeof badge === "number" && badge > 0 ? { badge: String(badge) } : {};
}

export function phoneTab({ badge, id, title }: Tab, icon: Element | undefined): PhoneTab {
	const svg = icon?.querySelector("svg") ?? undefined;
	return {
		id,
		title,
		...(svg === undefined ? {} : { icon: new XMLSerializer().serializeToString(svg) }),
		...badgeOf(badge),
	};
}
