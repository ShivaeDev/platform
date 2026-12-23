import type { TemplateEdit } from "#projects/templateEdits.ts";

export function before(anchor: string, text: string): TemplateEdit {
	return { anchor, count: 1, replacement: `${text}${anchor}` };
}

export function after(anchor: string, text: string): TemplateEdit {
	return { anchor, count: 1, replacement: `${anchor}${text}` };
}

export function buildFile(name: string, file: string, settings = ""): string {
	return `\t\t${name} = {isa = PBXBuildFile; fileRef = ${file};${settings} };\n`;
}

export function fileReference(name: string, type: string, path: string): string {
	return `\t\t${name} = {isa = PBXFileReference; lastKnownFileType = ${type}; path = ${path}; sourceTree = "<group>"; };\n`;
}
