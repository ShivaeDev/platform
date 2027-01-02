// How a file writes numbers and days. `undefined` is a file without a clear line, which a person is asked about once, and "mixed" is one that does both.
// `swapped` is for the days that an Excel of another country has turned into dates, with the day as the month.
export interface Writing {
	readonly decimal: "," | "." | "mixed" | undefined;
	readonly first: "day" | "mixed" | "month" | undefined;
	readonly swapped: boolean | undefined;
}
export type Answers = Partial<{ readonly decimal: "," | "."; readonly first: "day" | "month"; readonly swapped: boolean }>;

// `unclear` is a text that means something else in another country.
export type Read = { readonly text: string } | { readonly unclear?: keyof Writing; readonly wrong: string };
