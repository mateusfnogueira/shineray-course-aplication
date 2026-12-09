---
name: investigate-batch
description: 'Investigar múltiplos problemas relacionados de uma vez'
disable-model-invocation: true
---
Investigar múltiplos problemas relacionados de uma vez.

## Uso

Forneça uma lista de problemas. Para cada um, executar o mesmo processo do `investigate` e agrupar os resultados por causa raiz comum, se possível.

## Passos

1. Ler todos os arquivos relevantes para todos os problemas
2. Identificar se os problemas compartilham uma causa raiz comum
3. Agrupar problemas relacionados
4. Para cada grupo: causa raiz, arquivos afetados, correção proposta
5. Sugerir a ordem das correções para evitar regressões
