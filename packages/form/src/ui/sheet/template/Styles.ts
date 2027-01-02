import { HEAD, MAIN } from "@shivaedev/table/file/packed.ts";

export const LOOKS = { day: 3, heading: 1, hint: 2, moment: 4, money: 6, plain: 0, text: 5 };

// A text keeps the zero in front of a phone number. The other formats are Excel's own, so a day looks as everywhere on her computer.
const FORMATS = [
	"<xf/>",
	'<xf fontId="1" fillId="2" applyFont="1" applyFill="1"/>',
	'<xf fontId="2" applyFont="1" applyAlignment="1"><alignment vertical="bottom" wrapText="1"/></xf>',
	...[14, 22, 49, 4].map((format) => `<xf numFmtId="${format}" applyNumberFormat="1"/>`),
];
const FONT = '<sz val="11"/><name val="Calibri"/>';

export const STYLES = `${HEAD}<styleSheet xmlns="${MAIN}"><fonts count="3"><font>${FONT}</font><font><b/>${FONT}</font><font><i/><sz val="10"/><color rgb="FF666666"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE8EDF3"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="${FORMATS.length}">${FORMATS.join("")}</cellXfs><dxfs count="1"><dxf><font><color rgb="FFB42318"/></font></dxf></dxfs></styleSheet>`;
