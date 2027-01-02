// The rows of a file take the place of the list, so the ones that stand there would be lost without a word. A view can only throw.
export function typedOrFromFile(path: string, isBoth: boolean) {
	if (isBoth) {
		throw new Error(`The form asks for ${path} twice, as a list and with fromFile. Give the file a form of its own, whose command adds its rows.`);
	}
}
