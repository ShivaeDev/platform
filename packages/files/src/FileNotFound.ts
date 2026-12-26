import { Schema } from "effect";

export class FileNotFound extends Schema.TaggedError<FileNotFound>()("FileNotFound", { name: Schema.String }) {
	override get message(): string {
		return `There is no file ${this.name}`;
	}
}
