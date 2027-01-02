import type { Read } from "#ui/sheet/written/Writing.ts";

export type Typed = { readonly typed: unknown } | Extract<Read, { readonly wrong: string }>;

export function typedOr(read: Read): Typed {
	return "wrong" in read ? read : { typed: read.text };
}
