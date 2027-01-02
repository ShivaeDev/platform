set -euxo pipefail
export JAVA_HOME="$JAVA_HOME_21_X64"
node --conditions=@shivaedev/source packages/native/src/test-support/compileApps.ts
cd packages/native/.compile/everything
node --conditions=@shivaedev/source "$GITHUB_WORKSPACE/packages/native/tooling/source.ts" sync android
cd android
CODE=$(dirname "$(find app/src/main/java -name PushNotices.java)")
PACKAGE=$(sed -n 's/^package \(.*\);/\1/p' "$CODE/PushNotices.java")
cat > "$CODE/Trial.java" <<JAVA
package $PACKAGE;
import android.content.*;
import android.util.*;
import org.json.JSONObject;
// Stands where Google's service hands over an opened message.
public class Trial extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        try {
            String json = new String(Base64.decode(intent.getStringExtra("json"), Base64.DEFAULT), "UTF-8");
            switch (intent.getStringExtra("do")) {
                case "show": PushNotices.show(context, new PushMessage(json)); break;
                case "change": PushNotices.change(context, new PushMessage(json)); break;
                case "replace": PushNotices.replace(context, new PushMessage(json), "Told your agent", "Thanks"); break;
                default: JSONObject gone = new JSONObject(json); PushNotices.withdraw(context, gone.getString("k"), gone.optString("x", null), gone.getLong("s"));
            }
            Log.i("Trial", "done");
        } catch (Exception error) { Log.e("Trial", "failed", error); }
    }
}
JAVA
sed -i "s|</application>|<receiver android:name=\"$PACKAGE.Trial\" android:exported=\"true\" /></application>|" app/src/main/AndroidManifest.xml
./gradlew --no-daemon -q assembleDebug
mkdir -p /tmp/apps; cp app/build/outputs/apk/debug/app-debug.apk /tmp/apps/; echo "$PACKAGE" > /tmp/apps/package
