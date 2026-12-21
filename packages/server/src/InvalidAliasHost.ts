import { Data } from "effect";

export class InvalidAliasHost extends Data.TaggedError("InvalidAliasHost")<{ readonly host: string }> {
	override get message() {
		return `The alias host ${JSON.stringify(this.host)} is not a bare lowercase host name; write it like example.com, without a scheme, port or path.`;
	}
}
