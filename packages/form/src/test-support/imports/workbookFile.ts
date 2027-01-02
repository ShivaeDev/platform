import { Stream } from "effect";
import { Zip } from "effect/encoding";

const MAIN = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
const LINKS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

interface Parts {
	readonly book?: string;
	readonly merged?: string;
	readonly prefix?: string;
	readonly shared?: string;
	readonly sheets?: string;
	readonly styles?: string;
}

// An Excel file with what somebody hostile, or a careless program, puts into its first sheet. The second one holds a 2.
export function workbookFile(rows: string, { book = "", merged = "", prefix = "r", shared = "Shared", sheets, styles = "" }: Parts = {}) {
	const files = {
		"xl/_rels/workbook.xml.rels":
			'<Relationships><Relationship Id="r1" Target="worksheets/sheet1.xml"/><Relationship Id="r2" Target="worksheets/sheet2.xml"/></Relationships>',
		"xl/sharedStrings.xml": `<sst ${MAIN}><si><t>${shared}</t></si></sst>`,
		"xl/styles.xml": `<styleSheet ${MAIN}>${styles}</styleSheet>`,
		"xl/workbook.xml": `<workbook ${MAIN} xmlns:${prefix}="${LINKS}">${book}<sheets>${sheets ?? '<sheet name="A" r:id="r1"/>'}</sheets></workbook>`,
		"xl/worksheets/sheet1.xml": `<worksheet ${MAIN}><sheetData>${rows}</sheetData>${merged}</worksheet>`,
		"xl/worksheets/sheet2.xml": `<worksheet ${MAIN}><sheetData><row r="1"><c r="A1"><v>2</v></c></row></sheetData></worksheet>`,
	};
	return Stream.fromIterable(Object.entries(files).map(([path, text]) => Zip.file(path, text))).pipe(
		Stream.pipeThroughChannel(Zip.encode()),
		Stream.mkUint8Array,
	);
}

// One cell below the heading Value, with the format in which Excel shows it.
export function cellFile(attributes: string, inside: string, format = "General", book = "") {
	return workbookFile(`<row r="1"><c t="inlineStr"><is><t>Value</t></is></c></row><row r="2"><c s="1" ${attributes}>${inside}</c></row>`, {
		book,
		styles: `<numFmts><numFmt numFmtId="200" formatCode="${format}"/></numFmts><cellXfs><xf numFmtId="0"/><xf numFmtId="200"/></cellXfs>`,
	});
}
