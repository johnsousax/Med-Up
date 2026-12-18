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
  // servidor de retransmissão do vídeo (Metered, conta da NexusUp, plano grátis de 500 MB/mês).
  // Fica público no navegador por natureza; se alguém abusar, é só trocar a credencial no painel da Metered.
  turn: { urls: ['turn:global.relay.metered.ca:80', 'turn:global.relay.metered.ca:80?transport=tcp', 'turn:global.relay.metered.ca:443', 'turns:global.relay.metered.ca:443?transport=tcp'],
    username: '56994fade35c139026f7cf06', credential: '9BC/6nSWKy37AI1q' },
  turnApi: null,     // ou endereço que devolve as credenciais (Metered: 'https://<app>.metered.live/api/v1/turn/credentials?apiKey=…')
  version: '0.4.5'
};
