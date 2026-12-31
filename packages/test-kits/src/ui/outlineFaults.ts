// What a screen reader needs of every page and nobody sees on the screen. Each answer names the fix.
export function outlineFaults(page: Element): readonly string[] {
	const shown = [...page.querySelectorAll("main, h1, nav")].filter(
		(each) => each.closest("[hidden], dialog, [role=dialog], [role=alertdialog]") === null,
	);
	const mains = shown.filter((each) => each.localName === "main");
	const headings = shown.filter((each) => each.localName === "h1");
	const menus = shown.filter((each) => each.localName === "nav");
	const names = menus.map((menu) => menu.getAttribute("aria-label") ?? menu.getAttribute("aria-labelledby") ?? "");
	const twice = names.find((name, at) => name !== "" && names.indexOf(name) !== at);
	return [
		...(mains.length === 1 ? [] : [`The page has ${mains.length} main elements. Draw one h.main, in the page or in its frame.`]),
		...(headings.length === 1
			? []
			: [`The page has ${headings.length} h1 elements. Draw one: h.h1(title), with the title that view and frame are given.`]),
		...(headings.some((heading) => heading.textContent.trim() === "") ? ["The h1 of the page is empty. Give it words."] : []),
		...(menus.length > 1 && names.includes("") ? ['One h.nav of several has no name. Add .attr("aria-label", "…").'] : []),
		...(twice === undefined ? [] : [`Two h.nav are named "${twice}". Name each after what it leads to.`]),
	];
}
