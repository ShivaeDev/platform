import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { parseChangeset } from "#parser.ts";

const SHARED = '"@scope/one": minor\n"@scope/two": patch';

describe("changeset parsing", () => {
	it("reads quoted and bare YAML mappings, comments, CRLF and the bullets of each package with their continuations", () => {
		const parsed = Result.getOrThrow(
			parseChangeset({
				name: "feature.md",
				text: "---\r\n# Explicit bumps\r\n'@scope/one': 'minor' # breaking\r\n\"@scope/two\": \"patch\"\r\nplain-package: major\r\n---\r\n\r\n### Breaking\r\n\r\n- `plain-package`: A breaking change.\r\n  With a continuation.\r\n",
			}),
		);
		expect(parsed.packages).toStrictEqual({ "@scope/one": "minor", "@scope/two": "patch", "plain-package": "major" });
		expect(parsed.entries).toStrictEqual([{ package: "plain-package", section: "Breaking", text: "- A breaking change.\n  With a continuation." }]);
	});
	it.each([
		["a list as frontmatter", "- core", "### Fixed\n\n- A fix.", `use one YAML package: bump mapping per line, for example '"@scope/pkg": minor'.`],
		["empty frontmatter", "# no packages yet", "### Fixed\n\n- A fix.", "name at least one package and its explicit bump in frontmatter."],
		["a repeated package", "core: patch\ncore: minor", "### Fixed\n\n- A fix.", "name each package once in frontmatter."],
		["a missing bump", "core:", "### Fixed\n\n- A fix.", "core needs an explicit patch, minor or major bump."],
		["an unknown bump", "core: auto", "### Fixed\n\n- A fix.", "core needs an explicit patch, minor or major bump."],
		[
			"an indented package line",
			"core: minor\n  api: patch",
			"### Fixed\n\n- A fix.",
			`fix the frontmatter YAML (Invalid colon in plain scalar at line 2); use one YAML package: bump mapping per line, for example '"@scope/pkg": minor'.`,
		],
		["an unknown section", "core: patch", "### Features\n\n- A fix.", "use ### Added, ### Changed, ### Fixed, ### Breaking or ### Quality rules."],
		["a bullet outside a section", "core: patch", "- A fix.", "start each entry with '- ' under a ### section heading."],
		["prose under a section", "core: patch", "### Fixed\n\nA fix.", "start each entry with '- ' under a ### section heading."],
		["an empty bullet", "core: patch", "### Fixed\n\n- ", "write text after '- '."],
		["a section without bullets", "core: patch", "### Fixed", "add at least one release-note entry under a ### section heading."],
		[
			"a bullet that names no package",
			SHARED,
			"### Fixed\n\n- A fix.",
			"attribute each bullet to one package named in frontmatter with '- `package-name`: text'; found - A fix..",
		],
		[
			"a bullet that names another package",
			SHARED,
			"### Fixed\n\n- `@scope/typo`: A fix.",
			"attribute each bullet to one package named in frontmatter with '- `package-name`: text'; found - `@scope/typo`: A fix..",
		],
		["a bullet with only its package", SHARED, "### Fixed\n\n- `@scope/one`: ", "write text after the package attribution."],
	])("refuses %s and names the file and the repair", (_, header, body, repair) => {
		expect(Result.getOrThrow(Result.flip(parseChangeset({ name: "broken.md", text: `---\n${header}\n---\n\n${body}\n` }))).message).toBe(
			`broken.md: ${repair}`,
		);
	});
});
