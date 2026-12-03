import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/supabase/database.types";

// Next.js, Node.js runtime'da çalışan Server Component/proxy içindeki global
// fetch()'i otomatik olarak önbelleğe alabiliyor. supabase-js bu global
// fetch'i kullandığı için, cache:"no-store" açıkça verilmezse tenant/domain
// sorguları bayatlayıp yeni eklenen salon/domain'lerin görünmesini geciktirebilir.
export function createPublicClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      global: {
        fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
      },
    },
  );
}
