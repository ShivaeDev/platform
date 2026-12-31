import { type Codegen, Effect, Path } from "effect";
import { byText } from "#byText.ts";
import type { PlannedModule, PlannedOperation } from "#emit.ts";
import type { CodePart, DeclaredClass, ModuleFacts, OperationFacts, WireForm } from "#facts.ts";
import { importOf } from "#importOf.ts";
import { rejectionsOf } from "#rejections.ts";
import { specifierFor } from "#specifiers.ts";

export interface Placement {
	readonly output: string;
	readonly root: string;
}

function classesIn(form: WireForm | undefined): readonly DeclaredClass[] {
	if (form === undefined) {
		return [];
	}
	switch (form.form) {
		case "exported":
			return [form.declared];
		case "array":
			return classesIn(form.item);
		case "tuple":
			return form.elements.flatMap(classesIn);
		case "struct":
			return form.fields.flatMap((field) => classesIn(field.form));
		case "record":
			return [...classesIn(form.key), ...classesIn(form.value)];
		case "union":
			return form.members.flatMap(classesIn);
		case "nullOr":
		case "option":
			return classesIn(form.inner);
		case "literals":
		case "primitive":
			return [];
	}
}

const codeOf = Effect.fn("Build.codeOf")(function* (placement: Placement, parts: readonly CodePart[]) {
	const path = yield* Path.Path;
	return yield* Effect.forEach(parts, (part) =>
		Effect.gen(function* () {
			if (typeof part === "string") {
				return part;
			}
			const own = !path.relative(placement.root, part.writtenIn).startsWith("..");
			const specifier =
				own || !part.specifier.startsWith("#") || part.target === undefined
					? part.specifier
					: yield* specifierFor(placement.root, placement.output, part.target);
			return importOf(specifier ?? part.specifier, part.name, { local: part.local, typeOnly: part.typeOnly });
		}),
	);
});

function copiedOf(placement: Placement, parts: readonly CodePart[] | undefined) {
	return parts === undefined ? Effect.succeed(undefined) : codeOf(placement, parts);
}

const operationPlan = Effect.fn("Build.operationPlan")(function* (
	placement: Placement,
	label: string,
	operation: OperationFacts,
	refuse: (message: string) => void,
) {
	const { refusals, rejections } = yield* rejectionsOf(label, operation.failures);
	refusals.forEach(refuse);
	const classes = new Map<DeclaredClass, Codegen.Import>();
	for (const declared of [...classesIn(operation.success), ...rejections.map((rejection) => rejection.declared)]) {
		const specifier = yield* specifierFor(placement.root, placement.output, declared.file);
		if (specifier === undefined) {
			refuse(
				`${label}: ${declared.className} in ${declared.file} cannot be imported by the generated file; export it from a module its package exports`,
			);
		} else {
			classes.set(declared, importOf(specifier, declared.exportName));
		}
	}
	const planned: PlannedOperation = {
		classes,
		kind: operation.kind,
		name: operation.name,
		payload: yield* copiedOf(placement, operation.payload),
		rejections: rejections.flatMap(({ declared, tag }) => {
			const imported = classes.get(declared);
			return imported === undefined ? [] : [[tag, imported] as const];
		}),
		success: operation.success,
	};
	return planned;
});

export const plan = Effect.fn("Build.plan")(function* (placement: Placement, facts: ModuleFacts) {
	const path = yield* Path.Path;
	const refusals: string[] = [...facts.refusals];
	function refuse(message: string) {
		refusals.push(message);
	}
	const sorted = [...facts.operations].sort((left, right) => byText(left.name, right.name));
	const operations = yield* Effect.forEach(sorted, (operation) => operationPlan(placement, `${facts.name}.${operation.name}`, operation, refuse));
	const moduleSpecifier = (yield* specifierFor(placement.root, placement.output, facts.file)) ?? facts.file;
	const planned: PlannedModule = {
		exportName: facts.exportName,
		middleware: yield* copiedOf(placement, facts.middleware),
		module: importOf(moduleSpecifier, facts.exportName, { typeOnly: true }),
		name: facts.name,
		operations,
		source: path.relative(placement.root, facts.file),
		subject: yield* copiedOf(placement, facts.subject),
	};
	return { planned, refusals: [...new Set(refusals)] };
});
