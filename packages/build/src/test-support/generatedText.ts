// Reads the generated file the way a reviewer does: which wire entry an operation has and where its classes come from.

function wireLine(text: string, operation: string): string {
	return text.split("\n").find((line) => line.startsWith(`\t${operation}: { rejections: `)) ?? "";
}

export function successOf(text: string, operation: string): string {
	return /success: (?<success>.*?)(?:, transient: \[[^\]]*\])? \},$/u.exec(wireLine(text, operation))?.groups?.success ?? "no wire entry";
}

export function transientTagsOf(text: string, operation: string): readonly string[] {
	const listed = /transient: \[(?<listed>[^\]]*)\] \},$/u.exec(wireLine(text, operation))?.groups?.listed ?? "";
	return listed === "" ? [] : listed.split(", ").map((tag) => tag.slice(1, -1));
}

export function rejectionTagsOf(text: string, operation: string): readonly string[] {
	const listed = /rejections: \{ (?<listed>[^}]*) \}/u.exec(wireLine(text, operation))?.groups?.listed ?? "";
	return listed === "" ? [] : listed.split(", ").map((entry) => entry.split(": ")[0] ?? entry);
}

export function importSourceOf(text: string, local: string): string {
	const line = text
		.split("\n")
		.find((each) => each.startsWith("import ") && new RegExp(`[{,] (?:type )?(?:\\w+ as )?${local}(?:,| \\})`, "u").test(each));
	return /from "(?<source>[^"]+)";$/u.exec(line ?? "")?.groups?.source ?? `no import of ${local}`;
}

// The module the generated file imports an operation's rejection class from.
export function rejectionSourceOf(text: string, operation: string, tag: string): string {
	const listed = /rejections: \{ (?<listed>[^}]*) \}/u.exec(wireLine(text, operation))?.groups?.listed ?? "";
	const entry = listed.split(", ").find((each) => each === tag || each.startsWith(`${tag}: `));
	const local = entry?.split(": ")[1] ?? entry;
	return local === undefined ? `no import of ${tag}` : importSourceOf(text, local);
}

export function browserContractOf(text: string): readonly string[] {
	const lines = text.split("\n");
	const start = lines.findIndex((line) => / = clientContract\(\{$/u.test(line));
	const end = lines.findIndex((line, index) => index > start && line === "});");
	return start === -1 || end === -1 ? ["no browser contract"] : lines.slice(start, end + 1);
}
