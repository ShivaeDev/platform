import { Effect, Stream } from "effect";
import { Zip } from "effect/encoding";
import { cellOf, escaped, OWN_STYLES, STYLES } from "#file/cellOf.ts";
import { isFormatted, type SheetCell } from "#SheetCell.ts";

const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const PARTS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PACKAGE = "http://schemas.openxmlformats.org/package/2006";
const TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml";
const WIDEST = 60;
// Excel keeps the numbers below for its own formats.
const FIRST_FORMAT = 200;

type Cells = readonly (readonly SheetCell[])[];

function lengthOf(cell: SheetCell | undefined) {
	return isFormatted(cell) ? `${cell.value}${cell.format.replace(/[#0,.]/gu, "")}`.length : String(cell ?? "").length;
}

function sheetOf(rows: Cells, formats: readonly string[]) {
	const columns = (rows[0] ?? []).map((_, place) => {
		const width = Math.min(
			WIDEST,
			rows.reduce((widest, row) => Math.max(widest, lengthOf(row[place]) + 2), 0),
		);
		return `<col min="${place + 1}" max="${place + 1}" width="${width}" customWidth="1"/>`;
	});
	const [headings = [], ...others] = rows;
	const head = headings.map((cell) => cellOf(cell, STYLES.heading));
	const lines = others.map((row) => row.map((cell) => cellOf(cell, isFormatted(cell) ? OWN_STYLES + formats.indexOf(cell.format) : STYLES.plain)));
	const data = [head, ...lines].map((cells) => `<row>${cells.join("")}</row>`).join("");
	return `${HEAD}<worksheet xmlns="${MAIN}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${columns.join("")}</cols><sheetData>${data}</sheetData></worksheet>`;
}

function stylesOf(formats: readonly string[]) {
	const own = formats.map((format, place) => `<numFmt numFmtId="${FIRST_FORMAT + place}" formatCode="${escaped(format || "General")}"/>`).join("");
	const looks = formats.map((_, place) => `<xf numFmtId="${FIRST_FORMAT + place}" applyNumberFormat="1" xfId="0"/>`).join("");
	return `${HEAD}<styleSheet xmlns="${MAIN}">${own && `<numFmts count="${formats.length}">${own}</numFmts>`}<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="${OWN_STYLES + formats.length}"><xf xfId="0"/><xf fontId="1" applyFont="1" xfId="0"/><xf numFmtId="14" applyNumberFormat="1" xfId="0"/><xf numFmtId="22" applyNumberFormat="1" xfId="0"/>${looks}</cellXfs></styleSheet>`;
}

// An Excel file of one sheet whose first row holds the headings.
export function writeWorkbook(rows: Cells) {
	const formats = [...new Set(rows.flat().flatMap((cell) => (isFormatted(cell) ? [cell.format] : [])))];
	const files: readonly (readonly [path: string, text: string])[] = [
		[
			"[Content_Types].xml",
			`${HEAD}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${TYPE}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${TYPE}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${TYPE}.styles+xml"/></Types>`,
		],
		[
			"_rels/.rels",
			`${HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${PARTS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
		],
		[
			"xl/_rels/workbook.xml.rels",
			`${HEAD}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${PARTS}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${PARTS}/styles" Target="styles.xml"/></Relationships>`,
		],
		["xl/styles.xml", stylesOf(formats)],
		[
			"xl/workbook.xml",
			`${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${PARTS}"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>`,
		],
		["xl/worksheets/sheet1.xml", sheetOf(rows, formats)],
	];
	return Stream.fromIterable(files.map(([path, text]) => Zip.file(path, text))).pipe(
		Stream.pipeThroughChannel(Zip.encode()),
		Stream.mkUint8Array,
		Effect.orDie,
	);
}
