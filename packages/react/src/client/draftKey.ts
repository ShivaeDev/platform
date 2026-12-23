import { Hash } from "effect";
import type { Fields } from "@shivaedev/form/shape.ts";
import type { LooseOperation } from "#client/boundOperation.ts";

// The key is stored beside the text, so what the form is about stands in it only as a number: it may hold a token.
export function draftKey({ name, subject }: LooseOperation, fields: Fields, about: unknown): string {
	const whose = subject === undefined ? about : [about, subject];
	return [name, ...Object.keys(fields).sort((left, right) => left.localeCompare(right)), Hash.hash(whose)].join(" ");
}
