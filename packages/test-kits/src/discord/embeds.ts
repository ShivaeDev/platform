import { Schema } from "effect";

const Rest = Schema.Record(Schema.String, Schema.Unknown);
const TOTAL_LENGTH = 6000;

// Discord trims a text before it measures it.
function measured(value: string | null | undefined) {
	return value?.trim().length ?? 0;
}

function text(limit: number) {
	return Schema.String.check(Schema.makeFilter((value) => measured(value) <= limit));
}

const Author = Schema.StructWithRest(Schema.Struct({ name: text(256) }), [Rest]);
const Field = Schema.StructWithRest(Schema.Struct({ name: text(256), value: text(1024) }), [Rest]);
const Footer = Schema.StructWithRest(Schema.Struct({ text: text(2048) }), [Rest]);
const Embed = Schema.StructWithRest(
	Schema.Struct({
		author: Schema.optionalKey(Schema.NullOr(Author)),
		description: Schema.optionalKey(Schema.NullOr(text(4096))),
		fields: Schema.optionalKey(Schema.NullOr(Schema.Array(Field).check(Schema.isMaxLength(25)))),
		footer: Schema.optionalKey(Schema.NullOr(Footer)),
		title: Schema.optionalKey(Schema.NullOr(text(256))),
	}),
	[Rest],
);

export const Embeds = Schema.Array(Embed).check(Schema.isMaxLength(10));

function textLength({ author, description, fields, footer, title }: typeof Embed.Type) {
	const texts = [author?.name, description, footer?.text, title, ...(fields ?? []).flatMap(({ name, value }) => [name, value])];
	return texts.reduce((total, part) => total + measured(part), 0);
}

// Discord adds up the text of every embed in the message, not of each embed alone.
export function embedsTooLong(embeds: typeof Embeds.Type) {
	return embeds.reduce((total, embed) => total + textLength(embed), 0) > TOTAL_LENGTH;
}

export function richEmbeds(embeds: typeof Embeds.Type) {
	return embeds.map((embed) => ({ type: "rich", ...embed }));
}
