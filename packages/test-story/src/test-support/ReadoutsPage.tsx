import { useId } from "react";

export function ReadoutsPage() {
	const destinationLabelId = useId();
	const notesId = useId();
	const deliveriesLabelId = useId();
	const emailId = useId();
	const passwordId = useId();
	const nicknameId = useId();
	return (
		<main>
			<h1>Deliveries</h1>
			<section aria-label="Summary">
				Two <strong>ready</strong>
				<span hidden> secret</span>
			</section>
			<span id={destinationLabelId}>Destination</span>
			<section aria-labelledby={destinationLabelId}>London</section>
			<label htmlFor={notesId}>Notes</label>
			<output id={notesId}>Leave at reception</output>
			<h2 id={deliveriesLabelId}>Ready deliveries</h2>
			<table aria-labelledby={deliveriesLabelId}>
				<thead>
					<tr>
						<th>City</th>
						<th>Status</th>
						<th hidden>Internal</th>
					</tr>
				</thead>
				<tbody>
					<tr>
						<th scope="row">London</th>
						<td>
							<strong>Ready</strong>
							<span hidden> secret</span>
						</td>
					</tr>
					<tr hidden>
						<th>Hidden city</th>
						<td>Hidden status</td>
					</tr>
					<tr>
						<th scope="row">Paris</th>
						<td>In transit</td>
					</tr>
				</tbody>
			</table>
			<table aria-label="Archived deliveries">
				<tbody>
					<tr>
						<td>Rome</td>
					</tr>
				</tbody>
			</table>
			<form aria-label="Account" method="post">
				<label>
					Email
					<input aria-describedby={`${emailId}-hint`} aria-errormessage={`${emailId}-error`} aria-invalid="true" type="email" />
				</label>
				<p id={`${emailId}-hint`}>Used to sign in</p>
				<p id={`${emailId}-error`}>Enter an email address</p>
				<label>
					Password
					<input aria-describedby={passwordId} type="password" />
				</label>
				<p id={passwordId}>Too short: use at least 12 characters</p>
				<label>
					Nickname
					<input aria-errormessage={nicknameId} aria-invalid="false" />
				</label>
				<p hidden id={nicknameId}>
					Nickname taken
				</p>
			</form>
			<section aria-label="Repeated">First</section>
			<section aria-label="Repeated">Second</section>
			<section aria-label="Hidden summary" hidden>
				Hidden
			</section>
		</main>
	);
}
