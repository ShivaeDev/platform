type Sign = "#" | "$" | "/" | ":" | "<" | "@" | "[" | "{";

// What a text offers while somebody writes: first what then stands in the text, then what it is called, as in every other list of choices. The sign
// that it begins with, such as the "@" of "@ada" or the "[[" of "[[sword]]", opens the list, so a name without one could never be had.
export type Suggests = readonly (readonly [inserts: `${Sign}${string}`, words: string, more?: string | undefined])[];
