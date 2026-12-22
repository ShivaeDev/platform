import type { PackageProgram } from "#compiler/packageProgram.ts";
import type { ProgramFile } from "#compiler/programFiles.ts";
import type { Finding, SourceFile } from "#rule.ts";

export interface PackageCheck {
	readonly checks: (file: SourceFile) => boolean;
	readonly findings: (files: readonly ProgramFile[], compiled: PackageProgram) => readonly Finding[];
}
