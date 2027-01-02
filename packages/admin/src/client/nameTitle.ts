import { String } from "effect";

export function nameTitle(name: string): string {
	const words = name
		.replaceAll(/(?<=[a-z\d])(?=[A-Z])/gu, " ")
		.split(/[^\p{L}\p{N}]+/u)
		.filter((word) => word !== "")
		.join(" ")
		.toLowerCase();
	return String.capitalize(words);
}
