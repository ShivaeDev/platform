import { Result, Schema, type SchemaAST, SchemaParser } from "effect";
import { formatIssue } from "#formatIssue.ts";
import { NumberFromInput } from "#numberFromInput.ts";
import type { Read } from "#ui/schema/Plan.ts";

function reads(schema: Schema.Codec<unknown, unknown>): Read {
	const decode = SchemaParser.decodeUnknownResult(schema);
	return (draft) => {
		const typed = decode(draft);
		// A space that the phone's keyboard left at the end is no reason to refuse the text, unless the text without it is refused as well.
		const result = Result.isFailure(typed) && typeof draft === "string" ? Result.orElse(decode(draft.trim()), () => typed) : typed;
		return Result.isSuccess(result) ? { value: result.success } : { wrong: formatIssue(result.failure).issues[0]?.message ?? "" };
	};
}

export function reader(ast: SchemaAST.AST): Read {
	return reads(Schema.make<Schema.Codec<unknown>>(ast));
}

export function numberReader(ast: SchemaAST.AST): Read {
	return reads(NumberFromInput.pipe(Schema.decodeTo(Schema.make<Schema.Codec<number>>(ast))));
}

export function pickReader(ast: SchemaAST.AST): Read {
	const read = reader(ast);
	const own = ast.annotations?.message;
	return (draft) => (draft === undefined ? { wrong: typeof own === "string" ? own : "Pick one" } : read(draft));
}
