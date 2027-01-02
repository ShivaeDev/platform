type Act = (action: () => Promise<void>) => Promise<void>;

// A plugin answers a moment after its call, and nothing on the page says that one is on its way.
export function phoneAct(act: Act): Act {
	return async (action) => {
		await act(action);
		await new Promise((resolve) => {
			setTimeout(resolve);
		});
	};
}
