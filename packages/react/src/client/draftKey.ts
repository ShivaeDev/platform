import { Hash } from "effect";
import type { Fields } from "@shivaedev/form/shape.ts";

// The key is stored beside the text, so what the form is about stands in it only as a number: it may hold a token.
export function draftKey(operation: string, fields: Fields, about: unknown): string {
	return [operation, ...Object.keys(fields).sort((left, right) => left.localeCompare(right)), Hash.hash(about)].join(" ");
}
