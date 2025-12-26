import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export const SUPABASE_URL = "https://ndpjzaqmtumpuzllueuc.supabase.co";
export const SUPABASE_ANON_KEY =
  "sb_publishable_JO3erjLRgwHy8CJZPHU9tw_hYqE0eN1";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
