# App Android (APK) e alarme de remédio

## Por que um APK
No navegador, o lembrete só toca se o MedUp estiver aberto, e o som é um bipe curto. Para tocar **como despertador** (com o app fechado, a tela bloqueada e sem internet), o lembrete precisa ser do **próprio Android**. O APK é o mesmo app web dentro de uma casca nativa (Capacitor 8) com o plugin de notificações locais.

## Como o alarme funciona
- Cada dose dos **próximos 7 dias** vira um alarme do Android (`AlarmManager.setExactAndAllowWhileIdle`, `RTC_WAKEUP`). Ele acorda o celular em repouso e não depende de servidor nem de internet.
- A lista é refeita sempre que um remédio ou uma dose muda (`put` em `medup_medications`/`medup_dose_logs`) e toda vez que o app abre.
- Canal **"Remédios"** com importância máxima, vibração, luz azul e o **toque do MedUp** (`res/raw/medup_toque.ogg`, ~20 s, começa suave e cresce).
- Botões na notificação: **Tomei** (registra a dose e baixa o estoque) e **Lembrar em 15 min** (marca "adiada" e agenda um lembrete). Tocar na notificação abre o app na tela do alarme.
- "Adiar 15 min" dentro do app também agenda o lembrete no celular.
- Permissões: notificações (Android 13+) e "Alarmes e lembretes" (Android 12). No 13+ o app usa `USE_EXACT_ALARM`.
- Depois de reiniciar o celular, o plugin recoloca os alarmes (`BOOT_COMPLETED`).
- Código: `app/js/nativo.js`. No navegador esse arquivo não faz nada.

## O toque do MedUp
"Sobe e conversa": três notas subindo (Mi–Lá–Mi agudo, com um Dó# de apoio, acorde maior aberto, o **UP**) e duas "bolhas" curtas (o **balão** e o **ponto online** do símbolo). Timbre de sino suave com corpo de kalimba: chama atenção sem assustar. Esse som é **só** para remédio, para a pessoa aprender: tocou isso, é hora do remédio.
- `app/som/medup-toque.m4a`: 2 s (app no navegador).
- `app/som/medup-toque-alarme.m4a` e `res/raw/medup_toque.ogg`: 20 s, repetindo e crescendo (o grave entra a partir da 5ª repetição).

## Gerar o APK
1. Mudou algo em `app/` ou `mobile/` e deu push no `main`: o GitHub Actions (`.github/workflows/apk.yml`) monta e assina o APK.
2. O APK sai no ramo `apk` (`MedUp.apk` + `versao.json`).
3. Copiar `MedUp.apk` para `app/download/MedUp.apk`, publicar na Vercel. O link de download é **medup-eight.vercel.app/apk**.

A chave de assinatura não fica no repositório (público). Ela é criada no primeiro build e guardada no cache privado do Actions (`medup-keystore-v1`), então os APKs seguintes instalam por cima. Se o cache expirar (7 dias sem build), o próximo APK vem com chave nova e é preciso desinstalar o antigo. **Para a loja (Play Store), gerar uma chave definitiva e guardar como segredo do GitHub.**

## Limites desta versão (demonstração)
- O APK leva o app web dentro dele. Mudanças no site só chegam ao APK baixando um APK novo (o app avisa quando tem versão nova).
- Alguns fabricantes (Xiaomi, Samsung, Motorola) matam alarmes de apps "otimizados". Se não tocar, colocar o MedUp como **"Sem restrição"** em Bateria.
