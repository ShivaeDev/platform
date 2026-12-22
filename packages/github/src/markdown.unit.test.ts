import { expect, it } from "vitest";
import { codeSpan, tableCell } from "#markdown.ts";

it("uses a fence longer than every hostile backtick run", () => {
	expect(codeSpan("a`b``c``` @team <script> 😀")).toBe("````a`b``c``` @team <script> 😀````");
	expect(codeSpan("`edge`")).toBe("`` `edge` ``");
	expect(codeSpan(" padded ")).toBe("`  padded  `");
	expect(codeSpan("   ")).toBe("`   `");
	expect(codeSpan("")).toBe("");
	expect(codeSpan("one\r\ntwo\rthree\nfour")).toBe("`one two three four`");
});

it("keeps pipes, line endings, HTML and mentions inside one code cell", () => {
	expect(tableCell("a|b\r\n@team\r<script>\n`x` 😀")).toBe("``a\\|b @team <script> `x` 😀``");
	expect(tableCell("\\|\u2028x\u2029y")).toBe("`\\\\| x y`");
});
