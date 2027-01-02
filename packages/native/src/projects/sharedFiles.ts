// Java of Android's NativePage. A share sheet takes a file only from a place that other apps may read, so the page's file is copied there.
export const SHARED_FILES = `        // What the page shared before is gone with it, and nobody else deletes the copies.
        @Override
        public void load() {
            File[] files = shared().listFiles();
            if (files != null) {
                for (File file : files) {
                    file.delete();
                }
            }
        }

        private File shared() {
            return new File(getContext().getCacheDir(), "shared");
        }

        @PluginMethod
        public void shareFile(PluginCall call) {
            File folder = shared();
            File file = new File(folder, new File(call.getString("name", "file")).getName());
            folder.mkdirs();
            try (FileOutputStream out = new FileOutputStream(file)) {
                out.write(Base64.decode(call.getString("base64", ""), Base64.DEFAULT));
            } catch (IOException cause) {
                call.reject("The phone has no room for the file", cause);
                return;
            }
            Uri place = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", file);
            Intent send = new Intent(Intent.ACTION_SEND).setType(call.getString("type", "*/*")).putExtra(Intent.EXTRA_STREAM, place);
            send.setClipData(ClipData.newRawUri(file.getName(), place));
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getActivity().startActivity(Intent.createChooser(send, null));
            call.resolve();
        }

`;
