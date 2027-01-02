set -euxo pipefail
API=$1
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm.rules
sdk_list() { sdkmanager --list 2>/dev/null | grep -E "system-images;android-3[67]" | cut -c1-90; }
sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm
export PATH="$ANDROID_HOME/cmdline-tools/latest/bin:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$PATH"
IMAGE="system-images;android-$API;google_apis;x86_64"
sdk_list
(yes || true) | sdkmanager --install "$IMAGE" emulator platform-tools > /dev/null
echo no | avdmanager create avd -n phone -k "$IMAGE" -d pixel_6 --force
export ANDROID_AVD_HOME=$(dirname "$(find ~ -name phone.avd -maxdepth 5 2>/dev/null | head -1)")
emulator -avd phone -no-window -no-audio -no-boot-anim -gpu swiftshader_indirect -memory 3072 > /tmp/emulator.log 2>&1 &
mkdir -p /tmp/shots
timeout 400 adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done' || { cat /tmp/emulator.log; exit 1; }
sleep 20
python3 .github/trial/drive.py
