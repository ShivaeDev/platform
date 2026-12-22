export function FieldError({ error, id }: { readonly error: string | undefined; readonly id: string }) {
	if (!error) {
		return null;
	}
	return (
		<p className="text-destructive text-sm" id={id} role="alert">
			{error}
		</p>
	);
}
