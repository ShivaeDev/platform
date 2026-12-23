import { Effect } from "effect";
import { inThread } from "#adapters/inThread.ts";
import { manifestFiles, setManifestFiles } from "#manifestInventory.ts";
import { manifestReader } from "#manifestReader.ts";
import type { RuleInputs, SourceFile } from "#rule.ts";
import { byCheck, type Found, type PackageGroups, packageGroups, walkGroups } from "#rules/packageWalk.ts";

interface Share {
	readonly groups: PackageGroups;
	readonly ids: ReadonlySet<string>;
	readonly inputs: Omit<RuleInputs, "readText">;
	readonly manifests: readonly string[];
}

const THREADS = 2;
// Below this many files a thread and its compiler take longer to start than the walk takes.
const SMALL = 100;

// The largest packages are dealt out first, each to the thread with the fewest files so far.
function shared(groups: PackageGroups): readonly PackageGroups[] {
	const shares = Array.from({ length: Math.min(THREADS, groups.size) }, () => ({ files: 0, groups: new Map<string, readonly SourceFile[]>() }));
	for (const [directory, files] of [...groups].toSorted(([, left], [, right]) => right.length - left.length)) {
		const least = shares.reduce((chosen, share) => (share.files < chosen.files ? share : chosen));
		least.groups.set(directory, files);
		least.files += files.length;
	}
	return shares.map((share) => share.groups);
}

export const walkShare = Effect.fn("PackageChecks.walkShare")(function* ({ groups, ids, inputs, manifests }: Share) {
	const readText = yield* manifestReader(inputs.root);
	setManifestFiles(readText, manifests);
	return yield* walkGroups({ ...inputs, readText }, ids, groups);
});

// Each thread has a compiler of its own, and the run's other rules keep this one.
export const walkInThreads = Effect.fn("PackageChecks.walkInThreads")(function* ({ readText, ...inputs }: RuleInputs, ids: ReadonlySet<string>) {
	const groups = yield* packageGroups({ ...inputs, readText });
	if (groups.size === 1 && inputs.sources.length < SMALL) {
		return byCheck(yield* walkGroups({ ...inputs, readText }, ids, groups));
	}
	const manifests = manifestFiles({ ...inputs, readText });
	const walked = yield* Effect.forEach(
		shared(groups),
		(share) => inThread<readonly Found[]>("#adapters/walkThread.ts", { groups: share, ids, inputs, manifests } satisfies Share),
		{ concurrency: "unbounded" },
	);
	const order = [...groups.keys()];
	return byCheck(walked.flat().toSorted((left, right) => order.indexOf(left.directory) - order.indexOf(right.directory)));
});
