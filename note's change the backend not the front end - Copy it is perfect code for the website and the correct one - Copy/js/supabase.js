import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const supabaseUrl = "https://tumowhaurygbzzutsiqr.supabase.co";
const supabaseAnonKey = "sb_publishable_WMERuKYc3tG52ZzmF2BZQg_OWdLyEBX";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

const MAX_FILE_BYTES = 25 * 1024 * 1024;

const isConfigured = () =>
  supabaseUrl.startsWith("https://") && !supabaseAnonKey.includes("PASTE_");

export const uploadNoteFile = async (userId, file) => {
  if (!isConfigured()) {
    throw new Error("Add your Supabase URL and anon key in js/supabase.js");
  }

  if (!file) {
    throw new Error("Choose a file to upload.");
  }

  if (file.size > MAX_FILE_BYTES) {
    throw new Error("File must be smaller than 25 MB.");
  }

  const safeName = file.name.replace(/[^\w.\-]+/g, "_");
  const storagePath = `${userId}/${Date.now()}-${safeName}`;

  const { error } = await supabase.storage.from("notes").upload(storagePath, file, {
    cacheControl: "3600",
    upsert: false
  });

  if (error) {
    throw error;
  }

  const { data } = supabase.storage.from("notes").getPublicUrl(storagePath);

  return {
    fileUrl: data.publicUrl,
    storagePath,
    fileName: file.name,
    fileType: file.type || "unknown"
  };
};
