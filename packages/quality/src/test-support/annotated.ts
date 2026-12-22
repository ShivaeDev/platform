import type { Finding } from "#rule.ts";
import type { SeedFile } from "#testing/adapters/tree.ts";

// A rule must report exactly the lines that end in "// reported". Words after a colon are a part of its advice, and a mark alone on a line stands for the file. The rule never sees a mark, so an example can also be JSON or SQL.
export type AnnotatedFiles = Readonly<Record<string, string>>;

const MARK = /(?:^| )\/\/ reported(?:: )?/u;

function partsOf(line: string): { readonly code: string; readonly marks: readonly string[] } {
	const [code = "", ...marks] = line.split(MARK);
	return { code, marks };
}

export function withoutMarks(files: AnnotatedFiles): readonly SeedFile[] {
	return Object.entries(files).map(([path, text]) => ({
		content: text
			.split("\n")
			.map((line) => partsOf(line).code)
			.join("\n"),
		path,
	}));
}

function marksFor(expected: readonly string[], messages: readonly string[]): readonly string[] {
	const open = [...messages];
	const met = expected.filter((words) => {
		const index = open.findIndex((message) => message.includes(words));
		return index !== -1 && open.splice(index, 1).length === 1;
	});
	return [...met, ...open];
}

function marked(text: string, findings: readonly Finding[]): string {
	return text
		.split("\n")
		.map((line, index) => {
			const { code, marks } = partsOf(line);
			const here = findings.filter((finding) => (code === "" && marks.length > 0 ? finding.line === undefined : finding.line === index + 1));
			const found = marksFor(
				marks,
				here.map(({ message }) => message),
			);
			return [code, ...found.map((words) => `// reported${words === "" ? "" : `: ${words}`}`)].filter((part) => part !== "").join(" ");
		})
		.join("\n");
}

// Equal to the example when the rule reports what it should, and otherwise a diff at the line, with the advice.
export function withMarks(files: AnnotatedFiles, findings: readonly Finding[]): AnnotatedFiles {
	const known = Object.entries(files).map(([path, text]) => {
		const own = findings.filter(({ file }) => file === path);
		const forWholeFile = own.filter(({ line }) => line === undefined);
		const expectsWholeFile = text.split("\n").some((line) => partsOf(line).code === "" && partsOf(line).marks.length > 0);
		const unexpected = expectsWholeFile ? [] : forWholeFile.map(({ message }) => `// reported: ${message}`);
		return [path, [...unexpected, marked(text, own)].join("\n")] as const;
	});
	const unknown = findings.filter(({ file }) => files[file] === undefined).map(({ file, message }) => [file, `// reported: ${message}`] as const);
	return Object.fromEntries([...known, ...unknown]);
}
