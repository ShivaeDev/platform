import { Predicate, Schema, SchemaGetter } from "effect";
import { trusted } from "@shivaedev/kit/adapters/trusted.ts";
import { newName } from "#ui/newName.ts";

const PAGES_KEPT = 50;
const ids = new WeakMap<object, string>();
const kept = new Map<string, { readonly page: number; readonly value: unknown }>();
let page = 0;
let isLeaving = false;

// The router asks for everything on a page in one go as somebody leaves it. A list of 200 rows has more to remember than fifty other pages, so
// what goes first is a page and not a number of things.
function pageLeft() {
	if (!isLeaving) {
		isLeaving = true;
		page += 1;
		queueMicrotask(() => {
			isLeaving = false;
			for (const [id, each] of kept) {
				if (each.page <= page - PAGES_KEPT) {
					kept.delete(id);
				}
			}
		});
	}
	return page;
}

function idOf(value: unknown) {
	if (!Predicate.isObjectKeyword(value)) {
		return null;
	}
	const id = ids.get(value) ?? newName();
	ids.set(value, id);
	kept.set(id, { page: pageLeft(), value });
	return id;
}

// The router writes what a component holds into the browser's history, where it outlives the sign-out. What somebody has read or typed stays in
// the memory of this page instead, and the history gets only a name for it. So "back" finds it, and a reload starts afresh with `otherwise`.
export function inThisPage<T>(type: Schema.Codec<T, unknown>, otherwise: () => T): Schema.Codec<T, null | string> {
	return Schema.toType(type).pipe(
		Schema.encodeTo(Schema.NullOr(Schema.String), {
			decode: SchemaGetter.transform((id) => (id !== null && kept.has(id) ? trusted<T>(kept.get(id)?.value) : otherwise())),
			encode: SchemaGetter.transform(idOf),
		}),
	);
}

export function forgetThisPage() {
	kept.clear();
}
