import { Schema } from "effect";

export class NullRefused extends Schema.TaggedError<NullRefused>()("NullRefused", { columns: Schema.Array(Schema.String) }) {
	override get message() {
		return `When a person deletes their account, ON DELETE SET NULL empties columns that refuse null: ${this.columns.join(", ")}. Write Schema.NullOr in the model, and no "not null" in the migration`;
	}
}
