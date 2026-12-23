import type { ExceptionDeclaration } from "#exceptions/declaration.ts";

export interface BiomeOptions {
	readonly exceptions?: readonly ExceptionDeclaration[] | undefined;
	readonly liftAdapters?: boolean | undefined;
	readonly nonEffectFolders?: readonly string[] | undefined;
}
