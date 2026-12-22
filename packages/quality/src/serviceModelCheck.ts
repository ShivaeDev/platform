import { isObjectLiteralExpression } from "@typescript/native/ast";
import { Effect } from "effect";
import type { PackageProgram } from "#compiler/packageProgram.ts";
import { findingAt, type ProgramFile } from "#compiler/programFiles.ts";
import type { Finding, SourceFile } from "#rule.ts";
import { serviceOperationProblems } from "#serviceOperationProblems.ts";
import { type ServiceDefinition, serviceStateFindings } from "#serviceStateFindings.ts";
import { serviceAssemblyImports } from "#ts7/serviceAssemblyImports.ts";
import { directServiceDefinitions } from "#ts7/serviceAssemblySyntax.ts";

function definitionsIn(file: ProgramFile): readonly ServiceDefinition[] {
	return directServiceDefinitions(file.tree, serviceAssemblyImports(file.tree).definitions).flatMap(({ arguments: [config] }) =>
		config !== undefined && isObjectLiteralExpression(config) ? [{ config, file }] : [],
	);
}

function findingsIn(files: readonly ProgramFile[], compiled: PackageProgram): readonly Finding[] {
	const definitions = files.flatMap(definitionsIn);
	return [
		...serviceStateFindings(compiled, definitions),
		...definitions.flatMap(({ config, file }) =>
			serviceOperationProblems(compiled.checker, config, file.tree.fileName).map(({ message, node }) => findingAt(file, node, message)),
		),
	];
}

export function serviceModelCheck() {
	return Effect.succeed({ checks: ({ text }: SourceFile) => text.includes("defineService"), findings: findingsIn });
}
