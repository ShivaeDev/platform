import type { Node, SourceFile } from "typescript/ast";
import { functionOutline, functionText } from "#rules/copies/functionText.ts";
import { longFunctions, type WrittenFunction } from "#rules/copies/longFunctions.ts";
import { outsideNames } from "#rules/copies/outsideNames.ts";

interface Place {
	readonly file: string;
	readonly tree: SourceFile;
	readonly written: WrittenFunction;
}

function inSeveralFiles(places: readonly Place[], textOf: (place: Place) => string | undefined): readonly (readonly Place[])[] {
	const groups = Map.groupBy(places, textOf);
	groups.delete(undefined);
	return [...groups.values()].filter((group) => group.some(({ file }) => file !== group[0]?.file));
}

function isInside(outer: ReadonlySet<Node>, { parent }: Node): boolean {
	return parent !== undefined && (outer.has(parent) || isInside(outer, parent));
}

// The places of every function that stands in several files of one package, without the functions inside a copied one.
export function functionCopies(trees: ReadonlyMap<string, SourceFile>, packageOf: (file: string) => string): readonly (readonly Place[])[] {
	const places = [...trees].flatMap(([file, tree]) => longFunctions(tree).map((written) => ({ file, tree, written })));
	// Few functions share an outline, so only those are read word by word.
	const alike = inSeveralFiles(places, ({ tree, written }) => functionOutline(written, tree)).flat();
	const sameText = inSeveralFiles(alike, ({ file, tree, written }) => {
		const text = functionText(written, tree);
		return text === undefined ? undefined : `${packageOf(file)}\n${text}`;
	});
	const groups = sameText.flatMap((group) => inSeveralFiles(group, ({ file, tree, written }) => outsideNames(written, file, tree)));
	const copied = new Set<Node>(groups.flat().map(({ written }) => written));
	return groups.map((group) => group.filter(({ written }) => !isInside(copied, written)));
}
