import { type Type, TypeFlags } from "@typescript/native/sync";
import { browserLibraryType } from "#ts7/browserLibraryType.ts";

export function valueType(type: Type): boolean {
	return (
		browserLibraryType(type)
		|| (type.flags
			& (TypeFlags.Any
				| TypeFlags.Unknown
				| TypeFlags.Never
				| TypeFlags.StringLike
				| TypeFlags.NumberLike
				| TypeFlags.BooleanLike
				| TypeFlags.ESSymbolLike
				| TypeFlags.BigIntLike))
			!== 0
	);
}
