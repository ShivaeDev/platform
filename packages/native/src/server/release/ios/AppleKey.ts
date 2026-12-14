// How Xcode and App Store Connect let the command in: the id of a team API key and the file with its private half.
export interface AppleKey {
	readonly file: string;
	readonly id: string;
	readonly issuer: string;
}
