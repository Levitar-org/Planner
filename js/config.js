// Configuración de la aplicación.
// Con SUPABASE_URL y SUPABASE_KEY vacíos, la app funciona en modo demostración.
// La clave pública ("publishable" o "anon") puede estar en el navegador: los datos
// los protegen las políticas RLS. NUNCA pegar acá una clave "secret" o "service_role".
export const CONFIG = {
  SUPABASE_URL: 'https://igicwykbttmorkcvvver.supabase.co',
  SUPABASE_KEY: 'sb_publishable_xAZuhgm2L0X53gKouzufWw_zG2oLHwa',

  MARCA: 'Rosana Eventos',
  // Ruta al logo real, por ejemplo 'assets/logo.png'. Vacío = espacio reservado.
  LOGO: '',
  IDIOMA: 'es-AR',
  MONEDA: 'ARS',
};
