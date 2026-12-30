import { Schema, type SchemaAST, SchemaIssue } from "effect";

export function unexpectedKey(ast: SchemaAST.AST, key: string, inside: readonly string[] = []) {
	return new Schema.SchemaError(new SchemaIssue.Pointer([...inside, key], new SchemaIssue.UnexpectedKey(ast, key)));
}
