export function Alert({ message }: { readonly message: string | undefined }) {
	if (!message) {
		return null;
	}
	return <p role="alert">{message}</p>;
}
