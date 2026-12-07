import { Data } from "effect";

export class DuplicateRegistration extends Data.TaggedError("DuplicateRegistration")<{
	readonly first: string;
	readonly kind: "prompt" | "resource" | "resource template" | "tool";
	readonly name: string;
	readonly second: string;
}> {
	override get message() {
		return `MCP ${this.kind} ${this.name} is registered by both ${this.first} and ${this.second}; give it a name unique across the endpoint's audiences`;
	}
}
