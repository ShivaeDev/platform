import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { parseChangeset } from "#parser.ts";

describe("changeset parsing", () => {
	it("reads quoted and bare YAML mappings, comments, CRLF and multiline Markdown entries", () => {
		const parsed = Result.getOrThrow(
			parseChangeset({
				name: "feature.md",
				text: "---\r\n# Explicit bumps\r\n'@scope/one': 'minor' # breaking\r\n\"@scope/two\": \"patch\"\r\nplain-package: major\r\n---\r\n\r\n### Breaking\r\n\r\n- `plain-package`: A breaking change.\r\n  With a continuation.\r\n",
			}),
		);
		expect(parsed.packages).toStrictEqual({ "@scope/one": "minor", "@scope/two": "patch", "plain-package": "major" });
		expect(parsed.entries).toStrictEqual([{ package: "plain-package", section: "Breaking", text: "- A breaking change.\n  With a continuation." }]);
	});
	it("returns malformed YAML in the error channel with the parser's reason and its original non-enumerable cause", () => {
		const error = refusal('"\\q": patch');
		expect(error.message).toBe(
			`broken.md: fix the frontmatter YAML (Invalid YAML escape '\\q'); use one YAML package: bump mapping per line, for example '"@scope/pkg": minor'.`,
		);
		expect(error.cause).toBeInstanceOf(Error);
		expect(Object.getOwnPropertyDescriptor(error, "cause")?.enumerable).toBe(false);
	});
	it("treats a comment-only header like empty frontmatter", () => {
		expect(refusal("# no packages yet").message).toBe("broken.md: name at least one package and its explicit bump in frontmatter.");
	});
	it("reads YAML double-quoted escapes in package names", () => {
		expect(packages('"@scope/\\x6Fne": minor')).toStrictEqual({ "@scope/one": "minor" });
	});
	it("reads a flow mapping of packages", () => {
		expect(packages('{ "@scope/one": minor }')).toStrictEqual({ "@scope/one": "minor" });
	});
	it("treats an empty flow mapping like empty frontmatter", () => {
		expect(refusal("{}").message).toBe("broken.md: name at least one package and its explicit bump in frontmatter.");
	});
	it("refuses an empty package name", () => {
		expect(refusal('"": patch').message).toBe("broken.md: name each package once in frontmatter.");
	});
	it("ends a bump at a comment only after white space", () => {
		expect(packages("@scope/one: minor # note")).toStrictEqual({ "@scope/one": "minor" });
		expect(refusal("plain-package: minor#note").message).toBe("broken.md: plain-package needs an explicit patch, minor or major bump.");
	});
	it("asks for the bump of a package named without one", () => {
		expect(refusal("plain-package:").message).toBe("broken.md: plain-package needs an explicit patch, minor or major bump.");
	});
	it("refuses a mapping without white space after its colon", () => {
		expect(refusal("plain-package:minor").message).toBe(`broken.md: use one YAML package: bump mapping per line, for example '"@scope/pkg": minor'.`);
		expect(refusal('"@scope/one":minor').message).toBe(
			`broken.md: fix the frontmatter YAML (Unexpected content after quoted YAML scalar); use one YAML package: bump mapping per line, for example '"@scope/pkg": minor'.`,
		);
	});
	it("refuses a package line indented under the one before it", () => {
		expect(refusal("plain-package: minor\n  other-package: patch").message).toBe(
			`broken.md: fix the frontmatter YAML (Invalid colon in plain scalar at line 2); use one YAML package: bump mapping per line, for example '"@scope/pkg": minor'.`,
		);
	});
	it("refuses a repeated package before checking its bumps", () => {
		expect(refusal("plain-package: auto\nplain-package: minor").message).toBe("broken.md: name each package once in frontmatter.");
	});
});

function parse(header: string) {
	return parseChangeset({ name: "broken.md", text: `---\n${header}\n---\n\n### Fixed\n\n- A fix.\n` });
}

function packages(header: string) {
	return Result.getOrThrow(parse(header)).packages;
}

function refusal(header: string) {
	return Result.getOrThrow(Result.flip(parse(header)));
}
