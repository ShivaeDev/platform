export function moved<A>(rows: readonly A[], from: number, to: number) {
	const order = [...rows];
	order.splice(to, 0, ...order.splice(from, 1));
	return order;
}
