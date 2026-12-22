// The app's own storage holds the key, which no backup and no transfer to another phone takes along.
export function javaKey(id: string): string {
	return `package ${id};

import android.content.Context;
import android.content.SharedPreferences;
import java.security.SecureRandom;
import java.util.Base64;

final class PushKey {
    private static final String NAME = "device-key";

    private PushKey() {}

    private static SharedPreferences storage(Context context) {
        return context.getSharedPreferences("${id}.push", Context.MODE_PRIVATE);
    }

    static String read(Context context) {
        return storage(context).getString(NAME, null);
    }

    static synchronized String make(Context context) {
        String kept = read(context);
        if (kept != null) {
            return kept;
        }
        byte[] bytes = new byte[32];
        new SecureRandom().nextBytes(bytes);
        String key = Base64.getEncoder().encodeToString(bytes);
        return storage(context).edit().putString(NAME, key).commit() ? key : null;
    }
}
`;
}
