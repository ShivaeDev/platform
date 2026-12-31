export interface PublishedPackage {
	readonly name: string;
	readonly version: string;
}

export interface RaisedPackage extends PublishedPackage {
	readonly directory: string;
	readonly files: readonly string[];
}
