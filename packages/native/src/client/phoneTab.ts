import type { ReactNode } from "react";

export interface Tab<TId extends string = string> {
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
	readonly title: string;
}

// Both systems draw a badge of one space as an empty mark.
function badgeText(badge: Tab["badge"]): string | undefined {
	if (typeof badge === "number") {
		return badge > 0 ? String(badge) : undefined;
	}
	return badge === true ? " " : undefined;
}

export function phoneTab({ badge, id, title }: Tab, icon: Element | undefined): PhoneTab {
	const svg = icon?.querySelector("svg") ?? undefined;
	const text = badgeText(badge);
	return {
		id,
		title,
		...(svg === undefined ? {} : { icon: new XMLSerializer().serializeToString(svg) }),
		...(text === undefined ? {} : { badge: text }),
	};
}
