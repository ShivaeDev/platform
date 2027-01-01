import { Codegen, Order } from "effect";

function inFileOrder(left: Codegen.Import, right: Codegen.Import): number {
	return (
		Order.String(left.module, right.module)
		|| Number(left.kind !== "Named") - Number(right.kind !== "Named")
		|| Order.String(left.imported, right.imported)
		|| Order.String(left.local, right.local)
	);
}

// Codegen prints imports in the order they were added, so adding every import the file may use first, sorted, keeps the lines in
// specifier order; it ends no statement with a semicolon, and the generated file keeps the style of the code it sits beside.
export function generatedFile(header: string, imports: readonly Codegen.Import[], build: (file: Codegen.Module) => void): string {
	const file = new Codegen.Module();
	for (const each of [...imports].sort(inFileOrder)) {
		file.addImport(each);
	}
	build(file);
	const { declarations, imports: lines } = file.finalize();
	const statements = declarations.flatMap(({ fragments }) => ["", fragments.join("")]);
	return `${[header, ...lines.map((line) => `${line};`), ...statements].join("\n")}\n`;
}
