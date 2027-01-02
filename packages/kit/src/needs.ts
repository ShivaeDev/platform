// For an option that a control cannot do without. `T` is what somebody gave, inferred from the option itself, and `never` where nobody did. The
// options stay a plain type that way, so a wrong name among them is refused, and each error stands at what is wrong with the fix in its first line.

// Stands at the label, where the option is missing.
export type Lacking<T, TWords extends string, TLabel = string> = [T] extends [never] ? TWords : TLabel;

export type Fits<T, TWanted, TWords = TWanted> = [T] extends [TWanted] ? T : TWords;
