function violation(field: string) {
	return [
		{ "@type": "type.googleapis.com/google.firebase.fcm.v1.FcmError", errorCode: "INVALID_ARGUMENT" },
		{ "@type": "type.googleapis.com/google.rpc.BadRequest", fieldViolations: [{ description: "Invalid value", field }] },
	];
}

const UNREGISTERED = { "@type": "type.googleapis.com/google.firebase.fcm.v1.FcmError", errorCode: "UNREGISTERED" };

export const googleErrors = {
	invalidData: { error: { details: violation("message.data"), status: "INVALID_ARGUMENT" } },
	invalidToken: { error: { details: violation("message.token"), status: "INVALID_ARGUMENT" } },
	unregistered: { error: { details: [UNREGISTERED], status: "NOT_FOUND" } },
};
