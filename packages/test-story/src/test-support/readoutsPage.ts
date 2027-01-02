export const READOUTS_PAGE = `<main>
	<h1>Deliveries</h1>
	<section aria-label="Summary">
		Two <strong>ready</strong>
		<span hidden> secret</span>
	</section>
	<span id="destination-label">Destination</span>
	<section aria-labelledby="destination-label">London</section>
	<label for="notes">Notes</label>
	<output id="notes">Leave at reception</output>
	<h2 id="deliveries-label">Ready deliveries</h2>
	<table aria-labelledby="deliveries-label">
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
			<input aria-describedby="email-hint" aria-errormessage="email-error" aria-invalid="true" type="email">
		</label>
		<p id="email-hint">Used to sign in</p>
		<p id="email-error">Enter an email address</p>
		<label>
			Password
			<input aria-describedby="password-error" type="password">
		</label>
		<p id="password-error">Too short: use at least 12 characters</p>
		<label>
			Nickname
			<input aria-errormessage="nickname-error" aria-invalid="false">
		</label>
		<p hidden id="nickname-error">
			Nickname taken
		</p>
	</form>
	<section aria-label="Repeated">First</section>
	<section aria-label="Repeated">Second</section>
	<section aria-label="Hidden summary" hidden>
		Hidden
	</section>
</main>`;
