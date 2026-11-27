const SUPABASE_URL = "https://fharmbiytcbnkcngfxbo.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_ig-5z2yq4oAYNxywiTvhfA_oThHOzid";
const supabaseRaices = window.supabase
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;
