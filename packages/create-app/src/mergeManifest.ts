import { Equal, Predicate } from "effect";

type Fields = Readonly<Record<string, unknown>>;

function alphabetical(names: readonly string[]) {
	return names.every((name, index) => index === 0 || (names[index - 1] ?? "") < name);
}

function mergeFields(base: Fields, app: Fields, starter: Fields, path: string, kept: string[]): Fields {
	const names = [...Object.keys(app), ...Object.keys(starter).filter((name) => !(name in app || name in base))];
	const ordered = alphabetical(Object.keys(app)) ? names.toSorted((one, other) => (one < other ? -1 : 1)) : names;
	return Object.fromEntries(
		ordered.flatMap((name) => {
			const [was, own, next] = [base[name], app[name], starter[name]];
			if (own === undefined || Equal.equals(own, was)) {
				return next === undefined ? [] : [[name, next]];
			}
			if (Predicate.isReadonlyObject(own) && Predicate.isReadonlyObject(next)) {
				return [[name, mergeFields(Predicate.isReadonlyObject(was) ? was : {}, own, next, `${path}${name}.`, kept)]];
			}
			if (next !== undefined && !Equal.equals(next, was) && !Equal.equals(next, own)) {
				kept.push(`${path}${name}: ${JSON.stringify(next)}`);
			}
			return [[name, own]];
		}),
	);
}

// A merge by lines conflicts wherever the app and the starter each add a line in the same place, and then pnpm cannot read the file.
export function mergeManifest(base: Fields, app: Fields, starter: Fields) {
	const kept: string[] = [];
	return { kept, manifest: mergeFields(base, app, starter, "", kept) };
}
