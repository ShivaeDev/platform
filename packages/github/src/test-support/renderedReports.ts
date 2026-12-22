import { codeSpan, tableCell } from "#markdown.ts";

const HOSTILE = "`bad`` |\r\n<script>@org/team #123 [click](https://evil.test) 😀";
export const REPORT = `${codeSpan(HOSTILE)}\n\n| Name | Error |\n| --- | --- |\n| ${tableCell("lint")} | ${tableCell(HOSTILE)} |`;
export const LONG_REPORT = Array.from({ length: 20_000 }, (_, index) => `| test ${index} | failed |`).join("\n");
