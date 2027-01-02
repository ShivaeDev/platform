// What `money("EUR")` of `@shivaedev/money` makes.
export interface Money {
	readonly isForeign: (text: string) => boolean;
	readonly unit: string;
	(value: number): string;
}
