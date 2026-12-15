// Apple's names for the text that explains a question iOS asks the person, such as NSCameraUsageDescription. NFC's alone has no NS.
export function isPurposeName(name: string): boolean {
	return /^(?:NS\w+|NFCReader)UsageDescription$/u.test(name);
}
