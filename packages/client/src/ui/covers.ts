import { Equal } from "effect";

// Whether an input has everything that somebody asks for.
export function covers(input: unknown, asked: object): boolean {
	const sent = new Map(Object.entries(new Object(input)));
	return Object.entries(asked).every(([name, value]) => Equal.equals(sent.get(name), value));
}
