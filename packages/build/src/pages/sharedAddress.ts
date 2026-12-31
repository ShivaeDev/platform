import type { Copied } from "#emit.ts";
import type { WrittenPage } from "#pages/written.ts";

const VISITORS = new Set(['"anybody"', '"signedOut"']);

function textOf(parts: Copied | undefined): string {
	return (parts ?? []).map((part) => (typeof part === "string" ? part : part.local)).join("");
}

// Two addresses with parameters at the same places are one.
export function addressShape({ address }: Pick<WrittenPage, "address">): string {
	return address.replaceAll(/:[^/]+/gu, ":");
}

function readersOf(page: WrittenPage): string {
	return `${addressShape(page)} ${VISITORS.has(textOf(page.who))}`;
}

function readingOf({ address, params }: WrittenPage): string {
	return `${address} ${textOf(params)}`;
}

// What to change about pages that the app cannot tell apart, each as a sentence that starts with their names.
export function sharedAddresses(pages: readonly WrittenPage[], place: (file: string) => string): readonly string[] {
	function refused(by: (page: WrittenPage) => string, say: (group: readonly WrittenPage[]) => string | undefined): readonly string[] {
		return [...Map.groupBy(pages, by).values()].flatMap((group) => {
			const advice = group.length < 2 ? undefined : say(group);
			return advice === undefined ? [] : [`${group.map(({ file, name }) => `${name} (${place(file)})`).join(" and ")} ${advice}`];
		});
	}
	return [
		...refused(
			({ name }) => name,
			() => "have the same name, and links go by the name; rename one",
		),
		...refused(
			readersOf,
			([page]) =>
				`have the same address ${page?.address}; change one${page?.address.startsWith("/admin/") ? "" : ', or let one be for visitors with who: "anybody" and the other for people with who: "signedIn"'}`,
		),
		...refused(addressShape, (group) =>
			new Set(group.map(readingOf)).size < 2
				? undefined
				: "share an address and read it in two ways; give both the same parameters, with the same names and the same params: { … }",
		),
	];
}
