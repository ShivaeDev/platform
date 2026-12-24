export function amountText(amount: number): string {
	return amount.toLocaleString(undefined, { maximumFractionDigits: 2 });
}
