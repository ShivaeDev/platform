// Opens what the app's server sealed for this phone, with nothing of Android, so a test can run it on a computer.
export function javaSeal(id: string): string {
	return `package ${id};

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.util.Base64;
import javax.crypto.Cipher;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;

final class PushSeal {
    private static final int NONCE_BYTES = 12;
    private static final int TAG_BITS = 128;

    private PushSeal() {}

    static String open(String key, String sealed) throws GeneralSecurityException {
        try {
            byte[] envelope = Base64.getDecoder().decode(sealed);
            Cipher cipher = Cipher.getInstance("AES/GCM/NoPadding");
            SecretKeySpec secret = new SecretKeySpec(Base64.getDecoder().decode(key), "AES");
            cipher.init(Cipher.DECRYPT_MODE, secret, new GCMParameterSpec(TAG_BITS, envelope, 0, NONCE_BYTES));
            return new String(cipher.doFinal(envelope, NONCE_BYTES, envelope.length - NONCE_BYTES), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException malformed) {
            throw new GeneralSecurityException(malformed);
        }
    }
}
`;
}
