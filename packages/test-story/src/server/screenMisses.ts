const LISTED = 30;
const QUOTED = 120;

interface Named {
	readonly name: string;
	readonly role: string;
}

function listed(names: readonly string[]): string {
	const distinct = [...new Set(names)];
	const more = distinct.length - LISTED;
	return `${distinct
		.slice(0, LISTED)
		.map((name) => JSON.stringify(name))
		.join(", ")}${more > 0 ? ` and ${more} more` : ""}`;
}

export function rolesOnScreen(role: string, all: readonly Named[]): string {
	const same = all.filter((each) => each.role === role);
	if (same.length > 0) {
		return `Each ${role} on screen: ${listed(same.map(({ name }) => name))}`;
	}
	const named = all.filter((each) => each.name !== "" && each.role !== "option");
	const others = [...Map.groupBy(named, (each) => each.role)].map(([other, found]) => `  ${other} ${listed(found.map(({ name }) => name))}`);
	return [`No ${role} is on screen, but:`, ...others].join("\n");
}

export function fieldsOnScreen(names: readonly string[]): string {
	return names.length === 0 ? "No field is on screen." : `Each field on screen: ${listed(names)}`;
}

export function insideLongerText(longer: string | undefined): string {
	return longer === undefined
		? "help: Use text that identifies exactly one visible element."
		: `help: It stands inside ${JSON.stringify(longer.slice(0, QUOTED))}. A string is the whole text of an element, so look for a part with a regular expression.`;
}

export class MissingTarget extends Error {}

export function missed({ count, onScreen, target }: { readonly count: number; readonly onScreen: () => string; readonly target: string }): Error {
	const headline = `The screen has ${count} matches for ${target}.`;
	return count > 1
		? new Error(`${headline}\nhelp: Look inside the part you mean with within or dialog, or name one of them exactly.`)
		: new MissingTarget(`${headline}\n${onScreen()}`);
}
