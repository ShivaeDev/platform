import { Codegen } from "effect";
import { generatedFile } from "#generatedFile.ts";
import { importOf } from "#importOf.ts";
import { headerFor } from "#listHeader.ts";
import { WITH_ADMIN } from "#pages/adminArea.ts";
import { copiedCode, importsIn } from "#pages/copied.ts";
import type { WrittenPage } from "#pages/written.ts";

const ON_DEMAND = importOf("@shivaedev/client/ui/onDemand.ts", "onDemand");

export function pagesFile(pages: readonly (WrittenPage & { readonly specifier: string })[], hasAdmin: boolean): string {
	const imports = [...(hasAdmin ? [WITH_ADMIN] : []), ...(pages.length === 0 ? [] : [ON_DEMAND]), ...pages.flatMap(({ who }) => importsIn(who))];
	return generatedFile(headerFor("every page, each loaded when somebody goes there"), imports, (file) => {
		const all = file.declare("pages", { exact: true });
		const lines = pages.map(({ address, name, prerendered, specifier, title, who }) => {
			const known = [
				Codegen.code`load: () => import(${Codegen.literal(specifier)})`,
				Codegen.code`page: (file) => file.${name}`,
				Codegen.code`path: ${Codegen.literal(address)}`,
				...(prerendered ? ["prerendered: true"] : []),
				...(title === undefined ? [] : [Codegen.code`title: ${Codegen.literal(title)}`]),
				Codegen.code`who: ${copiedCode(file, who)}`,
			];
			return Codegen.code`\t${name}: ${file.addImport(ON_DEMAND)}({ ${Codegen.join(known, ", ")} }),\n`;
		});
		const listed = Codegen.code`{\n${lines}}`;
		file.define(all, [Codegen.code`export const ${all} = ${hasAdmin ? Codegen.code`${file.addImport(WITH_ADMIN)}(${listed})` : listed};`]);
	});
}
