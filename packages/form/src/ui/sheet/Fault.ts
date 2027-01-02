// What is wrong in one line of a file, in words for a person.
export interface Fault {
	readonly cell: string;
	readonly column: string;
	readonly line: number;
	readonly words: string;
}
