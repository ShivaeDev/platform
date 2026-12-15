// An RSA key of 2048 bits in SubjectPublicKeyInfo starts with 24 bytes that name the algorithm. What follows is the PKCS1 key, which is
// the form the plugin reads.
const ALGORITHM_BYTES = 24;
const LINE = /.{1,64}/gu;

export function pluginPublicKey(publicKey: string): string {
	const pkcs1 = Buffer.from(publicKey, "base64").subarray(ALGORITHM_BYTES).toString("base64");
	return ["-----BEGIN RSA PUBLIC KEY-----", ...(pkcs1.match(LINE) ?? []), "-----END RSA PUBLIC KEY-----"].join("\n");
}
