// A stack frame names a file before its line number, so a script's name is no secret's name.
const NAME = /(?<![\w.-])[\d_.-]*(?<key>[A-Za-z][\w.-]*)(?<!\.[cm]?[jt]sx?)(?:\\*["'])*\s*[=:]\s*/gu;
// Escaped JSON puts backslashes before its quotes, so a value ends at the quote that carries as many as its opening one.
const VALUE = /(?:(?<open>\\*["'])(?:(?!(?<!\\)\k<open>)[\s\S])*|[^\s"'&,;]*)/uy;

export function sensitiveAssignmentValues(text: string, sensitive: (key: string) => boolean): ReadonlyArray<readonly [number, number]> {
	const values: Array<readonly [number, number]> = [];
	for (const { groups, index, 0: assignment } of text.matchAll(NAME)) {
		const key = groups?.key ?? "";
		const start = index + assignment.length;
		const escaped = text[index - 1] === "\\";
		if (start < (values.at(-1)?.[1] ?? 0) || !(sensitive(key) || (escaped && sensitive(key.slice(1))))) {
			continue;
		}
		VALUE.lastIndex = start;
		const open = VALUE.exec(text)?.groups?.open ?? "";
		values.push([start + open.length, VALUE.lastIndex]);
	}
	return values;
}
