import base64, json, re, subprocess, time
def sh(c): return subprocess.run(["adb", "shell", c], capture_output=True, text=True).stdout
n = 0
def shot(name):
    global n; n += 1
    with open(f"/tmp/shots/{n:02d}-{name}.png", "wb") as f: subprocess.run(["adb", "exec-out", "screencap", "-p"], stdout=f)
ID = open("/tmp/apps/package").read().strip()
print(subprocess.run(["adb", "install", "-r", "-g", "/tmp/apps/app-debug.apk"], capture_output=True, text=True).stdout)
APP = [l[8:].strip() for l in sh("pm list packages -3").splitlines() if "example" in l][0]
print("app", APP, "android", sh("getprop ro.build.version.release").strip())
sh("settings put secure immersive_mode_confirmations confirmed")
sh(f"pm grant {APP} android.permission.POST_NOTIFICATIONS")
# Android 16 promotes only for an app whose switch is on.
print("promotion allowed:", sh(f"cmd appops set {APP} POST_PROMOTED_NOTIFICATIONS allow; cmd appops get {APP} POST_PROMOTED_NOTIFICATIONS").strip())
now = lambda: int(time.time() * 1000)
def tell(do, **message):
    message.setdefault("s", now())
    text = base64.b64encode(json.dumps(message).encode()).decode()
    sh(f"am broadcast -f 0x10000020 -n {APP}/{ID}.Trial --es do {do} --es json '{text}'"); time.sleep(2)
def message(key, mood="dry", **more):
    return dict(a="answer", b=f"Body of {key}.", i=f"id-{key}", x=key, k="agents", n="Your agents", r=f"/r/{key}", t=f"Title {key}", e=now() + 3600_000, f="Evening, via Claude",
        l=f"garden/{mood}", m=[{"t": "Going now"}, {"t": "In ten minutes"}, {"t": "Mute Evening"}], **more)
def active(what):
    dump = sh("dumpsys notification --noredact")
    rows = []
    for record in re.split(r"(?=NotificationRecord\()", dump.split("Notification List:")[-1].split("Snoozed")[0]):
        if f"pkg={APP}" not in record: continue
        tag = re.search(r"\btag=(\S+)", record); flags = re.search(r"flags=([A-Z_|0-9x]+)", record)
        group = re.search(r"groupKey=(\S+)", record); title = re.search(r"android.title=\S+ \(?([^)\n]*)", record)
        rows.append((tag and tag[1], group and group[1].split("|")[-1], flags and flags[1], title and title[1]))
    print("==", what); [print("    ", row) for row in rows]; return rows
def shade(name):
    sh("cmd statusbar expand-notifications"); time.sleep(3); shot(name)
    sh("uiautomator dump /sdcard/d.xml"); x = subprocess.run(["adb", "exec-out", "cat", "/sdcard/d.xml"], capture_output=True, text=True).stdout
    print("   shade:", [t for t in re.findall(r'text="([^"]+)"', x)][:40])
    sh("cmd statusbar collapse"); time.sleep(1)
tell("show", **message("one")); active("one stands"); shade("one")
tell("show", **message("two")); tell("show", **message("three")); time.sleep(4); active("three stand, each alone"); shade("three")
tell("change", **message("two", "wet")); active("the second got another picture"); shade("changed")
tell("withdraw", k="agents", x="two"); active("the second is gone, and its summary"); shade("withdrawn")
tell("replace", **message("one")); active("the first was answered"); shade("answered")
tell("show", **{**message("three"), "i": "id-three-again"}); active("the third was sent again under its key")
tell("withdraw", k="agents"); active("all gone")
tell("show", **{**message("short"), "e": now() + 8000}); active("one with eight seconds"); time.sleep(14); active("its time is over")
tell("show", **{**message("chip"), "h": "Go"}); time.sleep(3); shot("chip-beside-camera"); print(re.findall(r".*(?:PROMOTED|promoted).*", sh("dumpsys notification --noredact"))[:12]); active("with a chip"); shade("chip")
# A person swipes one away.
x = subprocess.run(["adb", "exec-out", "cat", "/sdcard/d.xml"], capture_output=True, text=True).stdout
spot = re.search(r'text="Title chip"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"', x)
if spot:
    y = (int(spot[2]) + int(spot[4])) // 2
    sh("cmd statusbar expand-notifications"); time.sleep(3); sh(f"input swipe 250 {y} 1050 {y} 120"); time.sleep(3); active("swiped away by hand"); shade("swiped")
else: print("no title to swipe")
tell("withdraw", k="agents"); tell("show", **{**message("keyless"), "x": ""}); tell("show", **{**message("keyless"), "x": "", "i": "id-keyless-2"}); tell("show", **message("beside")); active("the next one without a key took the place of the last, and one with a key stands beside it")
tell("withdraw", k="agents"); tell("show", **{**message("progress"), "g": 0.4, "h": None}); active("with progress"); time.sleep(2); shot("progress-beside-camera"); shade("progress")
tell("withdraw", k="agents"); plain = {k: v for k, v in message("plain").items() if k not in "xe"}
tell("show", **plain); tell("show", **{**plain, "i": "id-plain-2", "t": "Title plain 2"}); time.sleep(4); active("two plain ones, which Android may merge"); shade("plain")
tell("withdraw", k="agents")
for index in range(7): tell("show", **message(f"many{index}"))
time.sleep(5); active("seven stand"); shade("seven")
print(subprocess.run(["adb", "logcat", "-d", "-s", "Trial"], capture_output=True, text=True).stdout[-3000:])
print(subprocess.run("adb logcat -d -b events | grep -E 'notification_(enqueue|cancel|canceled|cancel_all)|am_kill|am_proc_died' | grep -E 'Notes|notif' | cut -c1-260 | head -150", shell=True, capture_output=True, text=True).stdout)
print(sh("dumpsys notification --noredact | grep -iE 'promot' | sort | uniq -c | head -20"))
