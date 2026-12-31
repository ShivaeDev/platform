// The trace of a failed request quotes its address, and a param may be the token of a mail.
export function paramsOf(path: string) {
	return ["*", ...Array.from(path.matchAll(/(?<=:)[^(\-./?]+/gu), ([name]) => name)];
}
