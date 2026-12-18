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

## Cadastro e videochamada de teste (v0.3)
1. **Celular (paciente):** abra o site → **Reiniciar demonstração** (se já usou) → **Criar minha conta**. Use dados fictícios; CPF de teste válido: `529.982.247-25`. O CEP preenche o endereço. Digite o código que aparece no cartão amarelo. Marque os 3 aceites obrigatórios.
2. Escolha o plano e confirme o pagamento (simulado). Em **Perfil** aparece o cadastro com o CPF mascarado.
3. **Plantão 24h** → marque um sintoma → **Chamar o médico** → permita câmera e microfone → o link do médico aparece na tela: toque em **WhatsApp** (abre o WhatsApp com a mensagem pronta, é só escolher o médico) ou em **Copiar link** e cole onde quiser. Depois disso a chamada espera o médico, sem virar simulação.
4. **Outro aparelho (médico):** abra o link no navegador (Chrome ou Safari) → aparece a tela de **chamada recebida** → **Atender** → permita câmera e microfone. Em poucos segundos aparece "Vídeo conectado" nos dois.
   Se alguém recarregar a página no meio, a chamada volta: o médico toca em **Entrar**; o paciente reconecta sozinho.
5. Teste mudo e câmera. Emita uma receita no meio da chamada. Encerre pelo médico: o paciente vai para o resumo e as câmeras desligam.

Dicas: há 40 s para atender antes do atendimento simulado. Os dois no mesmo Wi-Fi é o caminho mais garantido. Se aparecer "O vídeo não conectou nesta rede", toque em reconectar (ícone de telefone no app do médico) ou troque o celular do 4G para o Wi-Fi. No computador, "Abrir app do médico em outra janela" também funciona (mesma câmera nas duas janelas).

## Teste automático
O teste abre o app num navegador sem tela, simula o banco e percorre todos os fluxos acima, no tamanho de computador e de celular.

```bash
pip install playwright && python3 -m playwright install chromium
cd app && python3 -m http.server 8790 &
cd .. && python3 tests/fluxo_completo.py 1400 900 d
python3 tests/fluxo_completo.py 390 844 m
python3 tests/cadastro_video.py 1400 900 d     # cadastro + vídeo entre dois navegadores
python3 tests/cadastro_video.py 390 844 m
python3 tests/receituario.py 1400 900 d        # receita: criança (peso), dose acima da bula, antibiótico, adulto
python3 tests/receituario.py 390 844 m
```
O `cadastro_video.py` abre dois navegadores com câmera falsa do Chromium, faz o cadastro (com ViaCEP simulado), chama o plantão, atende pelo médico e confere que o vídeo chegou dos dois lados (`connected` e imagem com largura > 0).
Saída esperada: contagem de registros gravados e `ERRS []` (fora a fonte bloqueada no teste). Capturas em `/tmp/q_*.png`.

- `tests/mock_banco.py`: banco simulado com o mesmo comportamento de `medup_state` e `medup_save`.
- `tests/estado_exemplo.json`: estado inicial de um ambiente, exportado do banco real (dados fictícios).

## Conferir o banco real
No SQL Editor do Supabase do Katalogu:
```sql
select count(*) as ambientes, max(last_seen_at) as ultimo_uso from public.medup_workspaces;
```
