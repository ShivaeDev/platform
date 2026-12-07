import { expect, it } from "vitest";
import { emit, type PlannedModule, type PlannedOperation } from "#emit.ts";
import { importOf } from "#importOf.ts";

function operation(kind: PlannedOperation["kind"], name: string): PlannedOperation {
	return { classes: new Map(), kind, name, payload: undefined, rejections: [], success: { form: "primitive", primitive: "Void" }, transient: [] };
}

const planned: PlannedModule = {
	exportName: "Notes",
	keyScope: ['"session"'],
	middleware: undefined,
	module: importOf("#modules/notes/notes.ts", "Notes", { typeOnly: true }),
	name: "notes",
	operations: [operation("command", "create"), operation("query", "list"), operation("query", "get")],
	source: "src/modules/notes/notes.ts",
	subject: [importOf("@shivaedev/identity/subject.ts", "selfSubject")],
};

it("writes a module's subject and key scope into the browser's contract as written, and lists its queries and commands by name", () => {
	const text = emit(planned);

	expect(text.split("\n").filter((line) => /keyScope|subject|queries|commands|selfSubject"/u.test(line))).toStrictEqual([
		'import { selfSubject } from "@shivaedev/identity/subject.ts";',
		'\tcommands: ["create"],',
		'\tkeyScope: "session",',
		'\tqueries: ["list", "get"],',
		"\tsubject: selfSubject,",
	]);
});

it("writes a field or operation named __proto__ as a computed key, so the object literal holds it instead of taking it as its prototype", () => {
	const text = emit({
		...planned,
		operations: [
			{
				...operation("query", "__proto__"),
				success: {
					fields: [{ form: { form: "primitive", primitive: "String" }, mutable: false, name: "__proto__", optional: false }],
					form: "struct",
				},
			},
		],
	});

	expect(text.split("\n").filter((line) => line.includes("__proto__"))).toStrictEqual([
		'\t["__proto__"]: { rejections: {}, success: Schema.Struct({ ["__proto__"]: Schema.String }) },',
		'\tqueries: ["__proto__"],',
	]);
});

it("names a file's type-only and value imports on one line in the order of their names", () => {
	const text = emit({
		...planned,
		operations: [{ ...operation("command", "create"), rejections: [["Zed", importOf("#modules/notes/notes.ts", "Zed")]] }],
	});

	expect(text.split("\n").filter((line) => line.endsWith('from "#modules/notes/notes.ts";'))).toStrictEqual([
		'import { type Notes as NotesModule, Zed } from "#modules/notes/notes.ts";',
	]);
});
