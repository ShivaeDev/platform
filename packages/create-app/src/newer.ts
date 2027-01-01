import { Result, SemVer } from "effect";

// An app may pin what is no version, such as a range. Anything else than that then counts as newer.
export function newer(version: string, than: string) {
	return Result.getOrElse(
		Result.gen(function* () {
			return SemVer.isGreaterThan(yield* SemVer.parse(version), yield* SemVer.parse(than));
		}),
		() => version !== than,
	);
}
