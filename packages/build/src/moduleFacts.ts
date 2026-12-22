import { isArrayLiteralExpression, isIdentifier, isObjectLiteralExpression, isStringLiteral } from "@typescript/native/ast";
import type { ModuleProgram } from "#compiler/moduleProgram.ts";
import { copiedCode } from "#copiedCode.ts";
import { exportedSchemas } from "#exportedSchemas.ts";
import type { ModuleFacts } from "#facts.ts";
import { missingImports } from "#missingImports.ts";
import { initializerOf, moduleCalls, propertyOf } from "#moduleCalls.ts";
import { operationFacts } from "#operationFacts.ts";
import type { TypeReading } from "#typeReading.ts";

export interface Reach {
	readonly generated: string;
	// Every file the module imports, itself included.
	readonly reached: readonly string[];
}

function readingFor(opened: ModuleProgram, { generated, reached }: Reach, refuse: (message: string) => void) {
	const { checker, program } = opened;
	const exactOptionals = program.getCompilerOptions().exactOptionalPropertyTypes === true;
	const schemasOf = exportedSchemas(checker, program, reached);
	const missingImport = missingImports(opened, generated);
	return (label: string, operation: string): TypeReading => ({
		checker,
		exactOptionals,
		missingImport: (type) => missingImport(operation, type),
		program,
		refuse: (type, path, instead) => {
			refuse(`${label}: run returns ${checker.typeToString(type)} at ${path}, which has no exact wire form; ${instead}`);
			return undefined;
		},
		refuseServerOnly: (path, schemaClass) => {
			const where = schemaClass === undefined ? path : `${path}, a field of the Schema class ${schemaClass}`;
			refuse(
				`${label}: run returns a Redacted value at ${where}, which never leaves the server; return a public shape without that field, such as an object of the fields the browser needs`,
			);
			return undefined;
		},
		refuseUnresolved: (type, path, missing) => {
			refuse(`${label}: run returns ${checker.typeToString(type)} at ${path}, ${missing}`);
			return undefined;
		},
		schemasOf,
	});
}

export function moduleFacts(opened: ModuleProgram, file: string, reach: Reach): ModuleFacts {
	const { checker, program } = opened;
	const refusals = new Set<string>();
	function refuse(message: string) {
		refusals.add(message);
	}
	const empty = { exportName: "", file, keyScope: undefined, middleware: undefined, name: "", operations: [], subject: undefined };
	const source = program.getSourceFile(file);
	const calls = source === undefined ? [] : moduleCalls(source);
	const [call, ...others] = calls;
	if (call === undefined || others.length > 0) {
		return { ...empty, refusals: [`${file}: defines ${calls.length} modules; define exactly one module per file`] };
	}
	const definition = call.definition;
	const nameValue = definition !== undefined && isObjectLiteralExpression(definition) ? initializerOf(propertyOf(definition, "name")) : undefined;
	if (definition === undefined || !isObjectLiteralExpression(definition) || nameValue === undefined || !isStringLiteral(nameValue)) {
		return { ...empty, refusals: [`${file}: defineModule takes an object literal whose name is a string literal`] };
	}
	const name = nameValue.text;
	const exportName = call.variable.name.getText();
	if (!(call.exported && isIdentifier(call.variable.name))) {
		refuse(`${name}: export the module as a const, such as export const ${exportName} = defineModule(...)`);
	}
	const literal = definition;
	function copy(field: string) {
		const node = initializerOf(propertyOf(literal, field));
		return node === undefined ? undefined : copiedCode({ checker, label: `${name} ${field}`, program, refuse }, node);
	}
	const list = initializerOf(propertyOf(definition, "operations"));
	if (list === undefined || !isArrayLiteralExpression(list)) {
		refuse(`${name}: operations is an array literal of the module's operations`);
	}
	const reading = readingFor(opened, reach, refuse);
	const elements = list !== undefined && isArrayLiteralExpression(list) ? list.elements : [];
	const operations = elements.flatMap((element) => operationFacts({ checker, moduleName: name, program, reading, refuse }, element) ?? []);
	return {
		exportName,
		file,
		keyScope: copy("keyScope"),
		middleware: copy("middleware"),
		name,
		operations,
		refusals: [...refusals],
		subject: copy("subject"),
	};
}
