// The parts of an address that a page reads, such as `bookId` in /books/:bookId.
export function openNames(address: string): readonly string[] {
	return address.split("/").flatMap((part) => (part.startsWith(":") ? [part.slice(1)] : []));
}

function nameFault(names: readonly string[]): string | undefined {
	const odd = names.find((name) => !/^[A-Za-z_$][\w$]*$/u.test(name));
	if (odd !== undefined) {
		return `call :${odd} :${odd.replaceAll(/[^\w$]+(?<next>\w?)/gu, (_, next: string) => next.toUpperCase())}: a parameter has the name of a variable`;
	}
	const [again] = names.filter((name, at) => names.indexOf(name) !== at);
	return again === undefined ? undefined : `give each parameter a name of its own: :${again} is there twice`;
}

// What keeps an address from ever being found, and what to write instead.
export function addressFault(address: string): string | undefined {
	const parts = address === "/" ? [] : address.slice(1).split("/");
	if (/[#?]/u.test(address)) {
		return `write page("${address.split(/[#?]/u, 1)[0]}", { search: { … } }): what follows ? or # is no part of a page's address`;
	}
	if (!address.startsWith("/") || parts.includes("")) {
		return `write page("/${parts.filter((part) => part !== "").join("/")}"): each / stands between two parts`;
	}
	if (parts.some((part, at) => part.includes("*") && (part !== "*" || at < parts.length - 1))) {
		return "let * be the whole last part, such as /files/*";
	}
	return nameFault(openNames(address));
}
