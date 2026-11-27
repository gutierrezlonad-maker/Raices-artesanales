// Configuración de Supabase para Raíces Artesanales.
//
// Dónde encontrar estos dos valores:
//   Supabase > tu proyecto > Project Settings (engrane) > API
//     - "Project URL"                    -> SUPABASE_URL
//     - "anon" / "public" (API key)      -> SUPABASE_ANON_KEY
//
// La llave "anon" es pública por diseño: la seguridad la dan las reglas (RLS)
// que ya quedaron en la base de datos.
// NUNCA pegues aquí la llave "service_role": esa sí da control total.

const SUPABASE_URL = "https://gutierrezlonad-maker.github.io/Raices-artesanales/cuenta.html";
const SUPABASE_ANON_KEY = "sb_publishable_ig-5z2yq4oAYNxywiTvhfA_oThHOzid";
