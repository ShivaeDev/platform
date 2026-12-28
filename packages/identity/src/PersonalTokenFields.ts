import { Schema } from "effect";

export const PersonalTokenFields = Schema.Struct({
	name: Schema.Trim.pipe(
		Schema.decodeTo(Schema.String.check(Schema.isNonEmpty({ message: "Name the program that will use it." }), Schema.isMaxLength(100))),
	),
});
