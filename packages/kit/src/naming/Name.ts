// What tells a control from the others. Effect UI keeps the state of a component by its key, and no control asks an app for one.
export interface Traits {
	// `about`: the ids in what it does, or the `key` that the app gave. `inside`: the ids in what it opens. That draws it, so it is only asked
	// while one like it is open. `said`: what else a person reads, as the title of its question or the words of the button that opens it.
	readonly about: string;
	readonly inside?: (() => string) | undefined;
	readonly kind: string;
	readonly said: string;
	readonly words: string;
}

export interface Name {
	readonly opens: (open: boolean) => void;
	readonly place: string;
	readonly text: string;
}
