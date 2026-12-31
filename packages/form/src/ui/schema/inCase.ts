// Two cases may both have a field of one name, so a default inside a case is stored under the case it belongs to.
export function inCase(path: string, tag: string): string {
	return `${path}[${tag}].`;
}
