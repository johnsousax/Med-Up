/* Configuração pública do protótipo.
   Banco: projeto Supabase nukdhyvnotaxibfiflel (tabelas e funções medup_*), desde 18/12/2026.
   A chave abaixo é a chave PUBLICÁVEL (feita para ficar no navegador).
   As tabelas têm RLS fechado; o app só acessa pelas funções medup_state e medup_save,
   que exigem a chave secreta do ambiente de demonstração (parâmetro ?w= na URL).
   Para trocar de banco no futuro, mude só estas duas linhas. */
const MEDUP_CONFIG = {
  supabaseUrl: 'https://nukdhyvnotaxibfiflel.supabase.co',
  supabaseKey: 'sb_publishable_vtl3d300jD4ooRMxNbaXbw_Mlqk_dUv',
  pollMs: 3000,
  turn: null,
  // servidor de retransmissão do vídeo: a rota do próprio site devolve credencial temporária da Metered
  // (48 h, trocada a cada 24 h); a chave secreta fica só na Vercel. Ver api/turn.js.
  turnApi: '/api/turn',
  version: '0.5.1'
};
