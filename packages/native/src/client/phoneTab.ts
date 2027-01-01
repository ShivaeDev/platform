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
	readonly marked?: true;
	readonly title: string;
}

function badgeOf(badge: Tab["badge"]): Pick<PhoneTab, "badge" | "marked"> {
	if (badge === true) {
		return { marked: true };
	}
	return typeof badge === "number" && badge > 0 ? { badge: String(badge) } : {};
}

// The phones draw every shape of our icons but an ellipse, which is half of each database.
function asPath(ellipse: Element) {
	const [cx = 0, cy = 0, rx = 0, ry = 0] = ["cx", "cy", "rx", "ry"].map((name) => Number(ellipse.getAttribute(name)));
	const path = document.createElementNS(ellipse.namespaceURI, "path");
	for (const { name, value } of ellipse.attributes) {
		path.setAttribute(name, value);
	}
	path.setAttribute("d", `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`);
	return path;
}

export function svgOf(drawn: Element | undefined): Pick<PhoneTab, "icon"> {
	const onPage = drawn?.querySelector("svg") ?? undefined;
	if (onPage === undefined) {
		return {};
	}
	const svg = document.importNode(onPage, true);
	for (const ellipse of svg.querySelectorAll("ellipse")) {
		ellipse.replaceWith(asPath(ellipse));
	}
	return { icon: new XMLSerializer().serializeToString(svg) };
}

export function phoneTab({ badge, id, title }: Tab, icon: Element | undefined): PhoneTab {
	return {
		id,
		title,
		...svgOf(icon),
		...badgeOf(badge),
	};
}
