-- MedUp — protótipo (parte 5): receita estruturada.
-- Cada receita guarda os itens (medicamento, apresentação, dose, frequência, duração, quantidade, texto) em JSON,
-- para o app do paciente mostrar a receita formatada e criar lembretes sem precisar ler texto livre.
-- medup_save já grava qualquer coluna existente da tabela, então basta a coluna nova.
alter table public.medup_documents add column if not exists items jsonb;
