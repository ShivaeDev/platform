// The admin area and the account pages belong to Platform. Counting them would say nothing about what people do with the app.
const UNCOUNTED = /^(?:admin|identity)\./u;

export function isCounted(tag: string): boolean {
	return !UNCOUNTED.test(tag);
}
