import { Effect, Stream } from "effect";
import { Zip } from "effect/encoding";

export const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
export const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const PARTS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PACKAGE = "http://schemas.openxmlformats.org/package/2006";
const TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml";

interface Packed {
	readonly isHidden: boolean;
	readonly name: string;
	readonly xml: string;
}

// The Excel file around sheets that are written already. Their names are ours, so they need no escaping.
export function packed(sheets: readonly Packed[], styles: string) {
	const all = sheets.map((sheet, place) => ({ ...sheet, nth: place + 1 }));
	const types = all.map(({ nth }) => `<Override PartName="/xl/worksheets/sheet${nth}.xml" ContentType="${TYPE}.worksheet+xml"/>`);
	const links = all.map(({ nth }) => `<Relationship Id="sheet${nth}" Type="${PARTS}/worksheet" Target="worksheets/sheet${nth}.xml"/>`);
	const names = all.map(
		({ isHidden, name, nth }) => `<sheet name="${name}" sheetId="${nth}"${isHidden ? ' state="hidden"' : ""} r:id="sheet${nth}"/>`,
	);
	const files: readonly (readonly [path: string, text: string])[] = [
		[
			"[Content_Types].xml",
			`${HEAD}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${TYPE}.sheet.main+xml"/>${types.join("")}<Override PartName="/xl/styles.xml" ContentType="${TYPE}.styles+xml"/></Types>`,
		],
		[
			"_rels/.rels",
			`${HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${PARTS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
		],
		[
			"xl/_rels/workbook.xml.rels",
			`${HEAD}<Relationships xmlns="${PACKAGE}/relationships">${links.join("")}<Relationship Id="styles" Type="${PARTS}/styles" Target="styles.xml"/></Relationships>`,
		],
		["xl/styles.xml", styles],
		["xl/workbook.xml", `${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${PARTS}"><sheets>${names.join("")}</sheets></workbook>`],
		...all.map(({ nth, xml }) => [`xl/worksheets/sheet${nth}.xml`, xml] as const),
	];
	return Stream.fromIterable(files.map(([path, text]) => Zip.file(path, text))).pipe(
		Stream.pipeThroughChannel(Zip.encode()),
		Stream.mkUint8Array,
		Effect.orDie,
	);
}
