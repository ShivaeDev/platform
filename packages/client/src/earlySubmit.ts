const NAME = "@shivaedev/client/EarlySubmit";
const EarlySubmit = Symbol.for(NAME);

interface Holding {
	form?: HTMLFormElement;
	(event: SubmitEvent): void;
}
const page: typeof globalThis & { [EarlySubmit]?: Holding } = globalThis;

// Finished HTML has forms before the app runs. The browser would send one by itself, with a password in the address, and Effect UI drops it.
export const HOLDS_SUBMIT = `addEventListener("submit",globalThis[Symbol.for(${JSON.stringify(NAME)})]=function hold(event){event.preventDefault();hold.form=event.target},true)`;

// Sends the form that somebody sent before the app ran. What they typed is in it, because the app took the page over.
export function sendEarly(): void {
	const holding = page[EarlySubmit];
	if (holding === undefined) {
		return;
	}
	delete page[EarlySubmit];
	removeEventListener("submit", holding, true);
	if (holding.form?.isConnected === true) {
		holding.form.requestSubmit();
	}
}
