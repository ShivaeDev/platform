// The folder, the target and the product of the extension, which Xcode puts into the app as PlugIns/Push.appex.
export const EXTENSION = "Push";

export function extensionId(id: string): string {
	return `${id}.push`;
}
