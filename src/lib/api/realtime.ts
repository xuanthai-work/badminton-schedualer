import { supabase } from "@/lib/supabaseClient";

export function subscribeToTables(
  prefix: string,
  specs: { table: string; filter?: string }[],
  onChange: () => void
): () => void {
  let channel = supabase.channel(`${prefix}-${Math.random().toString(36).slice(2)}`);

  for (const spec of specs) {
    if (spec.filter) {
      channel = channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: spec.table,
          filter: spec.filter,
        },
        () => onChange()
      );
    } else {
      channel = channel.on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: spec.table,
        },
        () => onChange()
      );
    }
  }

  channel.subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
