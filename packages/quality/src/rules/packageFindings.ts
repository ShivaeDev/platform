import { Deferred, Effect } from "effect";
import type { RuleInputs, SourceFile } from "#rule.ts";
import { type Checked, type CheckId, walkPackages } from "#rules/packageWalk.ts";
import { walkInThreads } from "#rules/walkInThreads.ts";

type Walk = ReturnType<typeof walkInThreads>;
const walks = new WeakMap<readonly SourceFile[], Deferred.Deferred<Checked, Effect.Error<Walk>>>();

// A run walks the packages once, beside its other rules, and the checks that read the walk wait for it.
export function withPackageWalk<TValue, TError, TServices>(
	inputs: RuleInputs,
	ids: ReadonlySet<string>,
	run: Effect.Effect<TValue, TError, TServices>,
): Effect.Effect<TValue, TError, Effect.Services<Walk> | TServices> {
	return Effect.acquireUseRelease(
		Effect.sync(() => {
			const walked = Deferred.makeUnsafe<Checked, Effect.Error<Walk>>();
			walks.set(inputs.sources, walked);
			return walked;
		}),
		(walked) => Effect.map(Effect.all([Deferred.into(walkInThreads(inputs, ids), walked), run], { concurrency: "unbounded" }), ([, value]) => value),
		() => Effect.sync(() => walks.delete(inputs.sources)),
	);
}

export const packageFindings = Effect.fn("PackageChecks.packageFindings")(function* (inputs: RuleInputs, id: CheckId) {
	const walked = walks.get(inputs.sources);
	const checked = walked === undefined ? yield* walkPackages(inputs, new Set([id])) : yield* Deferred.await(walked);
	return checked.get(id) ?? [];
});
