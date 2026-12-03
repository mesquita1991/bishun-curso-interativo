# Bǐshùn Unified 3.4 — avaliação adaptativa experimental

## Fonte
O motor utiliza o grafo de identidades e os enunciados originais. Questões de reconhecimento lexical são formadas com glosas não duplicadas e alternativas distintas; as questões contextuais citam diálogos literalmente documentados e conferem a presença de arestas do grafo. Nova significa não resolvida anteriormente neste dispositivo.

## BKT / IRT / escolha
BKT fixa priori P(L0)=0,20, transição=0,08, guess=0,25 e slip=0,10. Rasch/IRT 1PL usa discriminação 1, priors Normal(0;1,5²), grade de −3 a 3 e dificuldade de itens estimada heurísticamente. Intervalos de 90% são condicionais a parâmetros não calibrados; não são estimativas certificadas de proficiência. A escolha combina ganho esperado de informação calculado em bits, novidade e revisões vencidas, nunca antecipando FSRS quando não existem itens novos.

## Aprendizagem e retenção
Cada resposta apresenta correção contextualizada, registra resultado real e atualiza os modelos; o agendador oficial ts-fsrs@5.4.1 (FSRS-6) empacotado para navegador agenda 90% de retenção solicitada. Resposta certa -> Good, errada -> Again, sem fabricar Hard/Easy ou datas legadas. Dados antigos mantêm integridade e iniciam FSRS apenas após nova revisão real.

Reconhecimento de uma forma lexical em fala escrita documentada não equivale à compreensão completa ou transferência comunicativa. A evidência contextual é restrita à mesma competência lexical. Exposição, reconhecimento, escrita e escuta continuam independentes.

## Persistência, auditoria e limites
Somente armazenamento local; importação/exportação JSON; até 600 eventos e 3.000 IDs de itens, com checagem de tipos. Avaliações futuras exigem calibração empírica, Brier score, log-loss, estabilidade de parâmetros, validade dos distratores, vieses entre perfis, investigação de transferência autêntica, retenção longitudinal e testes manuais WCAG 2.2 AA. Produção não é modificada.
