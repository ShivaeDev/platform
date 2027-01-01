import { Codegen } from "effect";
import type { Copied } from "#emit.ts";
import { generatedFile } from "#generatedFile.ts";
import { importOf } from "#importOf.ts";
import { headerFor } from "#listHeader.ts";
import { ADMIN_ROUTES, namesOf } from "#pages/adminArea.ts";
import { copiedCode, importsIn } from "#pages/copied.ts";
import { addressShape } from "#pages/sharedAddress.ts";
import type { WrittenPage } from "#pages/written.ts";

const ROUTE = importOf("effect/ui", "Route");
const SCHEMA = importOf("effect", "Schema");

function spread(file: Codegen.Module, fields: readonly Copied[], rest: readonly ReturnType<typeof Codegen.code>[]) {
	const [only] = fields;
	if (only === undefined && rest.length === 0) {
		return undefined;
	}
	if (only !== undefined && fields.length === 1 && rest.length === 0) {
		return copiedCode(file, only);
	}
	return Codegen.code`{ ${Codegen.join([...fields.map((each) => Codegen.code`...${copiedCode(file, each)}`), ...rest], ", ")} }`;
}

function given(fields: readonly (Copied | undefined)[]): readonly Copied[] {
	return fields.filter((each) => each !== undefined);
}

export function routesFile(pages: readonly WrittenPage[], hasAdmin: boolean): string {
	const text = pages.some((page) => page.text.length > 0) ? [SCHEMA] : [];
	const imports =
		pages.length === 0
			? []
			: [...(hasAdmin ? [ADMIN_ROUTES] : []), ROUTE, ...text, ...pages.flatMap(({ params, search }) => [params, search].flatMap(importsIn))];
	return generatedFile(headerFor("the address of every page"), imports, (file) => {
		const all = file.declare("routes", { exact: true });
		const lines = pages.flatMap((page) => {
			const plain = page.text.map((name) => Codegen.code`${name}: ${file.addImport(SCHEMA)}.String`);
			// Two pages at one address are one route until it is known who is there, so each has what either keeps in the address.
			const beside = pages.filter((each) => each !== page && addressShape(each) === addressShape(page));
			const searches = given([page, ...beside].map(({ search }) => search));
			const parts = { params: spread(file, given([page.params]), plain), search: spread(file, searches, []) };
			const fields = Object.entries(parts).flatMap(([key, code]) => (code === undefined ? [] : [Codegen.code`${key}: ${code}`]));
			const options = fields.length === 0 ? "" : Codegen.code`, { ${Codegen.join(fields, ", ")} }`;
			const names = hasAdmin ? namesOf(page) : [page.name];
			return names.map((name) => Codegen.code`\t${name}: ${file.addImport(ROUTE)}.make(${Codegen.literal(page.address)}${options}),\n`);
		});
		const ready = hasAdmin ? Codegen.code`\t...${file.addImport(ADMIN_ROUTES)},\n` : "";
		file.define(all, [Codegen.code`export const ${all} = {\n${ready}${lines}};`]);
	});
}
