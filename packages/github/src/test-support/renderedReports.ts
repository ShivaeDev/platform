import { codeSpan, tableCell } from "#markdown.ts";

const HOSTILE = "`bad`` |\r\n<script>@org/team #123 [click](https://evil.test) 😀";
export const REPORT = `${tableCell("<b>@team #123 [link](url)</b>")}\n\n${codeSpan(HOSTILE)}\n\n| Name | Error |\n| --- | --- |\n| ${tableCell(HOSTILE)} | ${tableCell(HOSTILE, "code")} |`;
export const LONG_REPORT = Array.from({ length: 20_000 }, (_, index) => `| test ${index} | failed |`).join("\n");
