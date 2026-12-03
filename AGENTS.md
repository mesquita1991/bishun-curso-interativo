# Política de execução e publicação do Bǐshùn

Aplica-se a todas as alterações, inclusive tarefas assistidas por IA.

## Desenvolvimento e CI

- Trabalhar em `unified-v3`; nunca modificar ou publicar `main` sem aprovação expressa.
- Agrupar alterações de uma etapa coerente em uma única árvore e um único push atômico. Realizar verificações locais/de lógica antes do push; não disparar Actions para cada arquivo ou ajuste intermediário.
- Consultar a última execução de CI da branch antes de qualquer push que dispare Actions. Se houver execução ativa ou pendente, não disparar outra. Se a execução anterior terminou, exigir pelo menos 120 segundos desde a criação da execução anterior. Preferir terminar e verificar uma rodada inteira antes de iniciar a seguinte.
- Se o intervalo ainda não tiver sido cumprido, conservar as alterações localmente/como objetos Git sem atualizar a ref; não usar sleeps artificiais em runners. O intervalo é uma regra operacional para quem dispara, não uma garantia do servidor GitHub.
- Uma validação completa por lote/SHA. Não combinar push e dispatch manual para o mesmo SHA. Usar dispatch manual ou rerun apenas quando a execução anterior não produzir evidência suficiente (falha transitória, por exemplo). Não reenfileirar por ansiedade.
- Não usar `[skip ci]` para código ou configuração que necessite validação. O PR em rascunho usa o check do SHA da branch; não existe gatilho pull_request duplicado. Se outro branch for usado, executar a validação manual nesse branch antes de integração.
- Antes de merge, exigir execução completa bem-sucedida para o SHA final e revisão dos resultados; não considerar uma aprovação antiga como validação de código novo. Se a branch base mudar, revalidar o resultado integrado. A concorrência não cancela a execução ativa, mas GitHub pode substituir um run pendente: evitar criar filas.
- A validação reúne build, integridade, regressão, FSRS candidato, navegador e axe. O artefato de preview é gerado nessa mesma execução.

## Produção

- O workflow único executa validação em `main` e `unified-v3`, ou por dispatch manual. A publicação só ocorre em `refs/heads/main`, após validação aprovada, usando o mesmo artefato compilado. Não existe segunda compilação automática para deploy.
- O fluxo anterior de publicação isolada é substituído na branch de desenvolvimento, não na produção vigente. A promoção depende de revisão e aprovação do PR.
- A auditoria automatizada WCAG não implica certificação de conformidade manual.

## Baseline

Execução #120, SHA 9b4f5c7ea5a43f6517e9d99bd79550737b5ac8ee, aprovada integralmente (grafo, navegador mobile/desktop, offline, FSRS candidato, axe e preview). A implementação 3.4 foi autorizada expressamente pelo usuário nesta solicitação; todo deploy permanece condicionado aos gates integrais.
