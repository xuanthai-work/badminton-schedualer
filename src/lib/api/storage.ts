import { supabase } from "@/lib/supabaseClient";

export async function uploadPublicFile(
  bucket: string,
  path: string,
  file: File,
  options: { contentType: string; upsert: boolean; cacheControl: string }
): Promise<string | null> {
  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(path, file, {
      contentType: options.contentType,
      upsert: options.upsert,
      cacheControl: options.cacheControl,
    });

  if (uploadError) throw new Error(uploadError.message);

  const { data } = supabase.storage.from(bucket).getPublicUrl(path);
  return data.publicUrl || null;
}

export function removeStorageObject(bucket: string, path: string): void {
  void supabase.storage.from(bucket).remove([path]);
}
