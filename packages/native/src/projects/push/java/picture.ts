import { quoted } from "#projects/push/quoted.ts";

// The notification shows before its picture is here, so a slow picture delays nothing and a missing one hides nothing.
export function javaPicture(id: string, host: string): string {
	return `package ${id};

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.util.Log;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;

final class PushPicture {
    private static final int LIMIT_BYTES = 10 * 1024 * 1024;
    private static final int LIMIT_MILLISECONDS = 8000;
    private static final int LONGEST_SIDE = 1024;

    private PushPicture() {}

    static Bitmap load(String address) {
        try {
            byte[] file = read(new URL(new URL(${quoted(host)}), address));
            BitmapFactory.Options options = new BitmapFactory.Options();
            options.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(file, 0, file.length, options);
            options.inJustDecodeBounds = false;
            options.inSampleSize = Math.max(1, Math.max(options.outWidth, options.outHeight) / LONGEST_SIDE);
            return BitmapFactory.decodeByteArray(file, 0, file.length, options);
        } catch (IOException missing) {
            Log.w("PushPicture", "A notification's picture did not load, so it shows without");
            return null;
        }
    }

    private static byte[] read(URL address) throws IOException {
        HttpURLConnection connection = (HttpURLConnection) address.openConnection();
        connection.setConnectTimeout(LIMIT_MILLISECONDS);
        connection.setReadTimeout(LIMIT_MILLISECONDS);
        try (InputStream body = connection.getInputStream()) {
            ByteArrayOutputStream file = new ByteArrayOutputStream();
            byte[] part = new byte[16384];
            for (int length = body.read(part); length != -1; length = body.read(part)) {
                file.write(part, 0, length);
                if (file.size() > LIMIT_BYTES) {
                    throw new IOException("The picture is larger than 10 MB");
                }
            }
            return file.toByteArray();
        } finally {
            connection.disconnect();
        }
    }
}
`;
}
