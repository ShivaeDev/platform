import type { ExceptionDeclaration } from "#exceptions/declaration.ts";
import type { OwnedPaths } from "#inventory/ownedPaths.ts";

export interface BiomeOptions {
	readonly exceptions?: readonly ExceptionDeclaration[] | undefined;
	readonly liftAdapters?: boolean | undefined;
	readonly nonEffectFolders?: readonly string[] | undefined;
	readonly owned?: OwnedPaths | undefined;
}
