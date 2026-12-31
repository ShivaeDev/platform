// Both projects mix the app's files with those of its plugins, so each sound says whose it is.
export function soundResource(name: string): string {
	return `push_${name}`;
}

export function soundFile(name: string): string {
	return `${soundResource(name)}.wav`;
}
