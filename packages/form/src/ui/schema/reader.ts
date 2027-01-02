import { Result, Schema, SchemaAST, SchemaParser } from "effect";
import { formatIssue, formatListIssue, formatRowsIssue } from "#formatIssue.ts";
import { NumberFromInput } from "#NumberFromInput.ts";
import { membersOf } from "#ui/schema/checks.ts";
import type { Read } from "#ui/schema/Plan.ts";

function reads(schema: Schema.Codec<unknown, unknown>, format = formatIssue): Read {
	const decode = SchemaParser.decodeUnknownResult(schema);
	return (draft) => {
		const typed = decode(draft);
		// A space that the phone's keyboard left at the end is no reason to refuse the text, unless the text without it is refused as well.
		const result = Result.isFailure(typed) && typeof draft === "string" ? Result.orElse(decode(draft.trim()), () => typed) : typed;
		return Result.isSuccess(result) ? { value: result.success } : { wrong: format(result.failure).issues[0]?.message ?? "" };
	};
}

export function reader(ast: SchemaAST.AST): Read {
	return reads(Schema.make<Schema.Codec<unknown>>(ast), membersOf(ast).some((member) => SchemaAST.isArrays(member)) ? formatListIssue : formatIssue);
}

export function rowsReader(ast: SchemaAST.AST): Read {
	return reads(Schema.make<Schema.Codec<unknown>>(ast), formatRowsIssue);
}

export function numberReader(ast: SchemaAST.AST): Read {
	return reads(NumberFromInput.pipe(Schema.decodeTo(Schema.make<Schema.Codec<number>>(ast))));
}

export function pickReader(ast: SchemaAST.AST, empty = "Pick one"): Read {
	const read = reader(ast);
	const own = ast.annotations?.message;
	return (draft) => {
		const result = draft === undefined ? undefined : read(draft);
		return result === undefined || (draft === null && "wrong" in result) ? { wrong: typeof own === "string" ? own : empty } : result;
	};
}
