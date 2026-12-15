// Apple's names for the text that explains a question iOS asks the person, such as NSCameraUsageDescription.
export function isPurposeName(name: string): boolean {
	return /^NS\w+UsageDescription$/u.test(name);
}
