import type { NativeApp } from "#NativeApp.ts";
import { partsOf } from "#projects/partsOf.ts";
import type { BundleManifest } from "#server/release/android/bundleManifest.ts";
import { verifiedLinks } from "#server/release/android/verifiedLinks.ts";
import { difference } from "#server/release/refuseSignedFile.ts";

const STATEMENTS = "asset_statements";

function statementProblems(actual: string | undefined, expected: string | undefined): readonly string[] {
	if (expected !== undefined) {
		return difference(`its ${STATEMENTS} entry`, actual, expected);
	}
	return actual === undefined ? [] : [`it has the ${STATEMENTS} entry ${actual}, and the declaration has no association`];
}

// What the bundle claims of the site against what sync writes for the declaration's association: the links it opens as verified,
// and the entry that includes the site's file for shared logins.
export function associationProblems(app: NativeApp, manifest: BundleManifest, strings: ReadonlyMap<string, readonly string[]>): readonly string[] {
	const android = partsOf(app).flatMap((part) => (part.android === undefined ? [] : [part.android]));
	const links = verifiedLinks(manifest.links);
	const declared = verifiedLinks(android.flatMap((part) => (part.links ?? []).filter(({ verified }) => verified).map(({ data }) => data)));
	const expected = android.map((part) => part.metaData?.[STATEMENTS]).find((value) => value !== undefined);
	const actual = manifest.statements === undefined ? undefined : strings.get(manifest.statements.replace(/^@string\//u, ""))?.join(", ");
	return [...(links === declared ? [] : [`its verified links are ${links} instead of ${declared}`]), ...statementProblems(actual, expected)];
}
