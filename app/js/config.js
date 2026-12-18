/* Configuração pública do protótipo.
   Banco provisório: Supabase do Katalogu (tabelas medup_*).
   A chave abaixo é a chave PUBLICÁVEL (feita para ficar no navegador).
   As tabelas têm RLS fechado; o app só acessa pelas funções medup_state e medup_save,
   que exigem a chave secreta do ambiente de demonstração (parâmetro ?w= na URL).
   Para trocar de banco no futuro, mude só estas duas linhas. */
const MEDUP_CONFIG = {
  supabaseUrl: 'https://xrejrjdlsvlnjrravlxd.supabase.co',
  supabaseKey: 'sb_publishable_ehwQaL_ecVpLMMEtLuDjPg_i4xNwL41',
  pollMs: 3000,
  turn: null,        // servidor de retransmissão do vídeo, fixo: { urls: 'turn:…', username: '…', credential: '…' }
  turnApi: null,     // ou endereço que devolve as credenciais (Metered: 'https://<app>.metered.live/api/v1/turn/credentials?apiKey=…')
  version: '0.4.3'
};
