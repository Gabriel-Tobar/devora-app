import { createBrowserClient } from "@supabase/ssr";
import { SUPABASE_CHAVE, SUPABASE_URL } from "@/lib/ambiente";
import type { Database } from "./tipos";

export const clienteNavegador = () => createBrowserClient<Database>(SUPABASE_URL, SUPABASE_CHAVE);
