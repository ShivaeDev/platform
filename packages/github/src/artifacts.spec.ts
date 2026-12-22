import { outcomes } from "@shivaedev/test-story/server/outcomes.ts";
import { github } from "#test/github.ts";
import { answers, artifactNeverEnds } from "#test/traits.ts";

const STORAGE = "/storage/archive.zip?signature=signed";

github.it(
	"an artifact comes out whole through GitHub's redirect, and the storage never sees the token",
	[],
	function* ({ callsSent, downloadArtifactWith }) {
		const entries = [
			{ content: "", path: "reports/" },
			{ compressed: true, content: "90% covered\n", path: "reports/coverage.txt" },
			{ content: "", path: "empty.txt" },
			{ content: Uint8Array.of(0, 255), path: "logo.png" },
		];
		yield* outcomes([
			["files", () => downloadArtifactWith(entries), ["reports/coverage.txt: 90% covered\n", "empty.txt: ", "logo.png: \u0000\u00FF"]],
			[
				"requests",
				() => callsSent(),
				["GET /repos/acme/widgets/actions/artifacts/7/zip 302 with alice's token 1", `GET ${STORAGE} 200 with no credential`],
			],
		]);
	},
);

github.it("an artifact that a stranger built to do harm is refused with the threat named", [], function* ({ downloadArtifactWith }) {
	const content = "harm";
	const zeros = "0".repeat(64 * 1024);
	yield* outcomes([
		["parent folder", () => downloadArtifactWith([{ content, path: "../escape" }]), "unsafe archive path: ../escape"],
		["absolute path", () => downloadArtifactWith([{ content, path: "/etc/passwd" }]), "unsafe archive path: /etc/passwd"],
		["Windows path", () => downloadArtifactWith([{ content, path: "C:\\escape" }]), "unsafe archive path: C:\\escape"],
		["link out of the archive", () => downloadArtifactWith([{ content: "../../etc", path: "link", symlink: true }]), "archive symlink: link"],
		[
			"one file twice",
			() =>
				downloadArtifactWith([
					{ content, path: "report.txt" },
					{ content, path: "report.txt" },
				]),
			"duplicate archive entry: report.txt",
		],
		[
			"a file that is also a folder",
			() =>
				downloadArtifactWith([
					{ content, path: "report" },
					{ content, path: "report/details.txt" },
				]),
			"duplicate archive entry: report/details.txt",
		],
		[
			"a folder that is also a file",
			() =>
				downloadArtifactWith([
					{ content, path: "report/details.txt" },
					{ content, path: "report" },
				]),
			"duplicate archive entry: report",
		],
		["a bomb", () => downloadArtifactWith([{ compressed: true, content: zeros, path: "zeros" }]), "archive entry zeros exceeds 100:1 compression"],
		[
			"a size that lies",
			() => downloadArtifactWith([{ compressed: true, content: zeros, declaredSize: 8, path: "zeros" }]),
			"archive extraction failed: invalid-archive",
		],
		[
			"too many files",
			() => downloadArtifactWith(Array.from({ length: 10_001 }, (_, index) => ({ content: "", path: String(index) }))),
			"archive over 10000 entries",
		],
	]);
});

github.it(
	"an artifact too large to download is let go before the rest arrives",
	[artifactNeverEnds(64)],
	function* ({ connectionReleased, downloadArtifact }) {
		yield* outcomes([
			["download", () => downloadArtifact({ byteLimit: 32 }), "archive over 32 bytes"],
			["connection", () => connectionReleased(STORAGE), "released"],
		]);
	},
);

github.it("an artifact too large to unpack is refused before its first file is unpacked", [], function* ({ downloadArtifactWith }) {
	const damaged = { content: "damaged", declaredSize: 1, path: "damaged.txt" };
	const large = { content: "x".repeat(64), path: "large.txt" };
	yield* outcomes([
		["the damaged file alone", () => downloadArtifactWith([damaged], { totalSizeLimit: 32 }), "archive extraction failed: invalid-archive"],
		["with the large file behind it", () => downloadArtifactWith([damaged, large], { totalSizeLimit: 32 }), "extracted archive over 32 bytes"],
	]);
});

const missingThenExpired = answers("artifact", "404 and 410", { status: 404 }, { status: 410 });
const storageFailures = answers(
	"storage",
	"403, another redirect and a page that is no archive",
	{ status: 403 },
	{ headers: { "location": "/elsewhere" }, status: 302 },
	{ chunks: ["not an archive"] },
);

github.it(
	"a missing artifact, an expired one, one that storage refuses or redirects again, and one that is no archive are told apart",
	[missingThenExpired, storageFailures],
	function* ({ downloadArtifact }) {
		yield* outcomes([
			["missing", () => downloadArtifact(), "artifact redirect answered HTTP 404"],
			["expired", () => downloadArtifact(), "artifact redirect answered HTTP 410"],
			["refused by storage", () => downloadArtifact(), "artifact download answered HTTP 403"],
			["redirected again", () => downloadArtifact(), "artifact download answered HTTP 302"],
			["not an archive", () => downloadArtifact(), "archive extraction failed: invalid-archive"],
		]);
	},
);
