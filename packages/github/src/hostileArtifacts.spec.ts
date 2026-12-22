import { expect } from "vitest";
import { artifactHolds, artifactUploadedUnzipped } from "#test/artifactTraits.ts";
import { github } from "#test/github.ts";
import type { ArchiveEntry } from "#test/zipArchive.ts";

github.it(
	"an ordinary artifact comes out whole, with its nested, empty and binary files",
	[
		artifactHolds("a folder, a compressed report in it, an empty file and an image", [
			{ content: "", path: "reports/" },
			{ compressed: true, content: "coverage: 95%", path: "reports/coverage.txt" },
			{ content: "", path: "empty.txt" },
			{ content: new Uint8Array([0, 255, 128]), path: "image.bin" },
		]),
	],
	function* ({ downloadArchive }) {
		expect(yield* downloadArchive()).toStrictEqual([
			{ bytes: new TextEncoder().encode("coverage: 95%"), path: "reports/coverage.txt" },
			{ bytes: new Uint8Array(), path: "empty.txt" },
			{ bytes: new Uint8Array([0, 255, 128]), path: "image.bin" },
		]);
	},
);

const hostile: readonly (readonly [string, readonly ArchiveEntry[], string])[] = [
	["a path that climbs out of it", [{ content: "", path: "../escape" }], "unsafe archive path: ../escape"],
	["an absolute path", [{ content: "", path: "/etc/passwd" }], "unsafe archive path: /etc/passwd"],
	["a Windows path", [{ content: "", path: "C:\\escape" }], "unsafe archive path: C:\\escape"],
	["a symbolic link", [{ content: "../outside", path: "link", symlink: true }], "archive symlink: link"],
	[
		"two files under one path",
		[
			{ content: "first", path: "report.txt" },
			{ content: "second", path: "report.txt" },
		],
		"duplicate archive entry: report.txt",
	],
	[
		"a bomb of 64 KiB packed into a few bytes",
		[{ compressed: true, content: "x".repeat(64 * 1024), path: "bomb" }],
		"archive entry bomb exceeds 100:1 compression",
	],
	[
		"a bomb that claims to unpack to one byte",
		[{ compressed: true, content: "x".repeat(64 * 1024), declaredSize: 1, path: "bomb" }],
		"archive extraction failed: invalid-archive",
	],
	["10,001 files", Array.from({ length: 10_001 }, (_, index) => ({ content: "", path: `f${index}` })), "archive over 10000 entries"],
];
for (const [threat, entries, refusal] of hostile) {
	github.it(`an artifact with ${threat} is refused`, [artifactHolds(threat, entries)], function* ({ downloadArchive }) {
		expect(yield* downloadArchive()).toBe(refusal);
	});
}

// Unpacking the first file would fail on its false size, so the size refusal shows that nothing was unpacked.
github.it(
	"an artifact that would unpack to more than the caller's 10 bytes in all is refused before anything is unpacked",
	[
		artifactHolds("a damaged file that declares 6 bytes and a sound one of 6 bytes", [
			{ content: "1", declaredSize: 6, path: "damaged" },
			{ content: "123456", path: "sound" },
		]),
	],
	function* ({ downloadArchive }) {
		expect(yield* downloadArchive({ totalSizeLimit: 10 })).toBe("extracted archive over 10 bytes");
	},
);

github.it("an artifact uploaded without a ZIP is refused as an invalid archive", [artifactUploadedUnzipped], function* ({ downloadArchive }) {
	expect(yield* downloadArchive()).toBe("archive extraction failed: invalid-archive");
});
