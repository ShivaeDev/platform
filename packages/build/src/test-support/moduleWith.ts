function constantOf(operation: string) {
	return `${operation.charAt(0).toUpperCase()}${operation.slice(1)}`;
}

// A module with one query for each entry: the body of its run, or its whole declaration in braces. The preamble holds what they use.
export function moduleWith(
	name: string,
	{
		operations,
		preamble,
		wire,
	}: { readonly operations: Readonly<Record<string, string>>; readonly preamble: string; readonly wire: "generated" | "none" },
): Readonly<Record<string, string>> {
	const constants = Object.keys(operations).map(constantOf).join(", ");
	const queries = Object.entries(operations).map(
		([operation, code]) =>
			`export const ${constantOf(operation)} = query("${operation}", ${code.startsWith("{") ? code : `{\n\t*run() {\n\t\t${code}\n\t},\n}`});\n`,
	);
	return {
		[`src/modules/${name}/${name}.ts`]: `import { defineModule } from "@shivaedev/contract/defineModule.ts";
${wire === "generated" ? `import { ${name}Wire } from "#generated/modules/${name}/${name}.ts";\n` : ""}import { ${constants} } from "#modules/${name}/operations.ts";

export const ${constantOf(name)} = defineModule({ name: "${name}", operations: [${constants}], wire: ${wire === "generated" ? `${name}Wire` : "{}"} });
`,
		[`src/modules/${name}/operations.ts`]: `import { query } from "@shivaedev/contract/operation.ts";\n${preamble}\n${queries.join("\n")}`,
	};
}
