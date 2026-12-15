# 12 · Como testar

## Roteiro de demonstração (2 minutos)
1. **Paciente:** Conhecer os planos → escolha um plano → Confirmar pagamento (simulado).
2. **Remédios:** veja as doses de hoje e a adesão. Toque em **Testar alarme** → Tomei.
3. **Assistente:** pergunte "Esqueci de tomar a Losartana", "Anota pressão 12 por 8", "adicionar Vitamina D 2000 UI às 9h" (toque em Conferir e salvar).
4. **Agenda:** Consulta com a Dra. Helena → escolha dia e horário (vêm da agenda dela) → Confirmar.
5. **Plantão 24h:** escolha um sintoma → Chamar o médico.
6. **Médico:** Atender agora → escreva no prontuário → Receita → Assinar → encerrar.
7. **Paciente:** no resumo, **Criar lembretes desta receita**.
8. **Médico → Agenda:** Dia, Semana, Horários (adicione um horário no sábado), Plantões (peça troca).
9. **Gestão:** Escala (escale um médico no turno aberto), Médicos (valide o CRM do Dr. Felipe), Vídeo do dia (novo tema).

**Em dois aparelhos:** "Copiar link desta demonstração" e abra no outro. O paciente no celular e o médico no computador se veem em até 3 segundos.

## Teste automático
O teste abre o app num navegador sem tela, simula o banco e percorre todos os fluxos acima, no tamanho de computador e de celular.

```bash
pip install playwright && python3 -m playwright install chromium
cd app && python3 -m http.server 8790 &
cd .. && python3 tests/fluxo_completo.py 1400 900 d
python3 tests/fluxo_completo.py 390 844 m
```
Saída esperada: contagem de registros gravados e `ERRS []` (fora a fonte bloqueada no teste). Capturas em `/tmp/q_*.png`.

- `tests/mock_banco.py`: banco simulado com o mesmo comportamento de `medup_state` e `medup_save`.
- `tests/estado_exemplo.json`: estado inicial de um ambiente, exportado do banco real (dados fictícios).

## Conferir o banco real
No SQL Editor do Supabase do Katalogu:
```sql
select count(*) as ambientes, max(last_seen_at) as ultimo_uso from public.medup_workspaces;
```
