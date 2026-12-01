# Dashboard de Customer Success da Engrena

Plano de implementação e referência da demonstração com dados fictícios. Revisão de 1º de dezembro de 2026.

## 1. Fluxo observado no ChatEngrena

Em **Conversas › Todas as Conversas**, o atendente acessa a caixa de entrada, as filas de conversas abertas, próprias ou sem atribuição e as opções de Kanban, Orçamentos e Agendamentos. A conversa concentra o atendimento e o envio de orçamento. A IA pode responder e agendar conforme a configuração. A equipe envia orçamentos de serviço. A cotação de pneus pela IA depende de estoque integrado.

O **Kanban** indica onde cada oportunidade está. No funil consultado, as etapas eram **Mensagem Inicial**, **Envio de Orçamento**, **Follow Up**, **Recuperação**, **Negociação**, **Agendamento Realizado** e **Cliente Fechado**. A interface oferece visões Kanban e Lista e permite acessar diferentes funis. As regras precisam considerar os IDs e a configuração de cada funil. O título da coluna serve para orientação. A conversa, o agendamento ou o registro do serviço confirma o que aconteceu.

**Prioridades** reúne as obrigações que pedem ação. A tela permite alternar **Equipe** e **Minhas**, filtrar por **Atendimento**, **Pátio** e **Pós-venda** e identificar itens atrasados ou sem responsável. Na revisão foi possível visualizar, por exemplo, preparação de proposta e orçamento pendente para revisão. Uma pendência de orçamento pode estar visível tanto no Kanban quanto em Prioridades. O dado para a nota precisa representar uma só obrigação comercial, com o mesmo identificador nas duas origens.

## 2. Abas da demonstração

| Área | Conteúdo e uso |
| --- | --- |
| Visão geral | Saúde operacional média, distribuição, cobertura por oficina ao detalhar, satisfação, risco e ações prioritárias da carteira. |
| Operação › Conversas | Indicadores e histórico da oficina, origem dos contatos, ligações e respostas úteis no prazo. |
| Operação › Kanban | Distribuição por etapa no fim da semana e oportunidades cuja etapa foi confirmada. A quantidade de cards é informativa. |
| Operação › Prioridades | Pendências por área, sinais para Customer Success e registro de intervenções com responsável, prazo e evidência. |
| Operação › Agenda e pátio | Agendamentos, contatos da semana que agendaram, presença, falta, reagendamento e desfechos pendentes. |
| Operação › Resultados | Orçamentos enviados, serviços com fechamento documentado, valor registrado, pós-venda em atraso e satisfação. |
| Prioridades | Fila consolidada de Customer Success. Filtra por área, oficina, gravidade, tipo e situação e permite abrir a oficina no detalhe. |
| Relatórios | Resumo semanal, variações, recuperação, intervenções, sinais recorrentes, satisfação e risco. Permite imprimir e baixar texto. |

Na versão com dados reais, cada pendência deve mostrar prazo, responsável, área, origem e atalho para a conversa, card ou registro autorizado. Uma pendência sem responsável continua elegível. A demonstração apresenta agregados e sinais fictícios por oficina; ela não contém conversas, cards individuais ou dados reais.

## 3. Saúde operacional de 0 a 100

| Chave e indicador | Peso | Meta inicial | Casos elegíveis | Execuções válidas |
| --- | ---: | ---: | --- | --- |
| `response` Resposta útil no prazo | 25 | 80% | Obrigações de resposta com vencimento no período. A primeira resposta e uma transferência que exige atuação humana são obrigações distintas. | Primeira resposta que atende à necessidade ou encaminha de forma útil, até o prazo do ator responsável. Uma saudação automática isolada não satisfaz o critério. |
| `priorities` Prioridades no prazo | 30 | 85% | Ações comerciais únicas devidas no período, como proposta, follow-up, recuperação ou retorno de negociação. | Conclusões com evidência até o vencimento. A evidência precisa fechar a obrigação aberta, inclusive se a ação também estiver no Kanban. |
| `kanban` Kanban atualizado | 20 | 90% | Oportunidades distintas que exigiram conferência após uma mudança material no período. | Etapa no corte coerente com o último fato verificado. Um card que está na etapa certa sem movimentação adicional pode cumprir a regra. |
| `patio` Agenda e pátio atualizados | 15 | 90% | Desfechos de agendamentos devidos no período. | Presença, falta ou reagendamento registrados até o prazo operacional. |
| `closure` Fechamentos documentados | 10 | 90% | Serviços confirmados como executados no período, identificáveis em fonte operacional independente. | Registro completo até o corte da semana, com vínculo à oportunidade, data, serviço e valor. |

O atendimento entra em um único indicador de resposta útil e no prazo. A antiga contagem de ações foi substituída por coerência do Kanban. Acompanhamento de orçamento foi ampliado para todas as ações comerciais devidas. Pós-venda automatizado gera sinal próprio para investigação, assim como falhas técnicas. Satisfação de 1 a 5, risco de cancelamento, volume de anúncios e valor registrado aparecem como sinais independentes da nota.

### Fórmula e qualidade da base

- Com fonte íntegra e ao menos cinco casos elegíveis, `taxa_pct = 100 × executados ÷ elegíveis`. A contribuição é `peso × min(taxa_pct ÷ meta_pct, 1)`.
- Fonte indisponível ou amostra de um a quatro casos mantém o peso aplicável, exclui o indicador da soma de pesos válidos e reduz a cobertura. Zero oportunidades **comprovadas** ou recurso confirmado fora do escopo exclui o peso aplicável. No contrato da demo, `count` com `0/0` representa zero oportunidades; a integração real deve registrar o motivo da não aplicação separadamente.
- `cobertura_pct = 100 × soma dos pesos válidos ÷ soma dos pesos aplicáveis`. Base sem peso aplicável tem cobertura de 0% na demo. A nota exige cobertura mínima de 70%, resposta válida e prioridades comerciais válidas quando aplicáveis. Assessoria sem ChatEngrena aparece como **Não se aplica**.
- `nota = arredondar(100 × soma das contribuições ÷ soma dos pesos válidos)`. Classifique pela nota arredondada. **85 a 100** é Saudável, **60 a 84** é Atenção e **0 a 59** é Crítico. O estado **Sem base** tem nota nula. Uma nota de 0 exige base válida e zero execução nos indicadores computados.

Exemplo com todos os pesos válidos: taxas de 72%, 68%, 90%, 90% e 45% geram respectivamente 22,5, 24, 20, 15 e 5 pontos. Soma 86,5. A nota arredondada é **87 de 100**, Saudável, com 100% de cobertura. Se a única fonte ausente for Prioridades, ainda restam 70% de cobertura, mas a nota fica **Sem base** enquanto o indicador obrigatório estiver pendente.

### Janelas e unidades

- Semana e dias úteis seguem o fuso, os horários e os feriados da oficina. Os padrões propostos são 5 minutos para IA ativa e 15 minutos úteis para a equipe, contados da entrada ou da transferência conforme o responsável. Confirme essas regras com Operação antes de adotar em produção. Pendências aguardando o cliente ficam fora enquanto nenhuma ação da oficina está devida.
- Resposta e prioridade comercial entram pela data de vencimento, inclusive quando abriram antes da semana. O desfecho entra na semana em que deveria ser registrado. O Kanban é um retrato no corte, com uma observação por oportunidade elegível. Fechamento usa a execução confirmada e o registro existente no corte. Defina com a Engrena a tolerância de registro antes da implantação.
- Identifique cada evento de maneira idempotente por origem e ID. Para obrigações, use `(oficina, unidade, tipo, entidade, ocorrência)` ou um identificador canônico estável. Relacione IDs do card, conversa e prioridade à mesma oportunidade. Reaberturas, novas transferências e prorrogações devem preservar o histórico. Crie nova obrigação somente quando houver um novo fato que a justifique. O mesmo evento pode informar duas leituras diferentes, por exemplo, provar a conclusão da proposta e ajudar a conferir a etapa. Ele gera uma única obrigação de proposta.

## 4. Prioridades, intervenções e risco

| Sinal | Regra na demonstração | Gravidade e encaminhamento |
| --- | --- | --- |
| Intenção de cancelamento | Intenção explícita registrada | Crítica, Gestão da Engrena |
| Falha técnica | Falha crítica aberta | Alta, Suporte e implantação |
| Contato sem resposta | Pelo menos um contato com mais de 60 minutos úteis sem resposta | Alta, Liderança da oficina |
| Insatisfação | Nota conhecida de até 3 de 5 | Alta, Customer Success |
| Prioridade comercial vencida | Pelo menos cinco ações devidas e mais de 20% delas vencidas e ainda abertas | Média, Liderança da oficina |
| Etapas do Kanban desatualizadas | Pelo menos cinco oportunidades, menos de 70% das etapas coerentes e sem falha crítica aberta | Média, Customer Success |
| Desfecho de pátio pendente | Pelo menos um agendamento com desfecho em atraso | Média, Liderança da oficina |
| Pós-venda vencido | Pelo menos um envio previsto em atraso | Média, Customer Success |

A demonstração consolida um alerta por oficina, tipo e semana. O registro da intervenção guarda problema, fonte, causa, ação, responsável e prazo. A conclusão requer evidência. A pendência de origem só fica **Normalizado** se a base confirmar a normalização. Quando faltar evidência, fica **A verificar**. Um alerta pode continuar ativo após a conclusão de uma intervenção. Na produção, preserve a ocorrência e a trilha de auditoria entre semanas, inclusive reaberturas. Mostre casos de atendimento individual só para perfis autorizados.

Em ordem, sem registro semanal o risco fica **Em avaliação**. Intenção de cancelar, falha crítica aberta ou alerta ativo de insatisfação indicam **Alto**. Outros alertas pendentes ou nota crítica indicam **Atenção**. Nota válida sem esses sinais, ou Assessoria com retorno registrado, indica **Baixo**. Os demais casos ficam **Em avaliação**. Mensalidade exposta soma o valor vigente dos contratos de risco alto. Ela mede a exposição da Engrena.

## 5. Dados, interface e relatório

| Dados de exemplo | Campos e interpretação |
| --- | --- |
| Oficina | `id`, `name`, `initials`, `plan`, `since`, `monthly`, `phase`, `owner`, `next`. `monthly` é a mensalidade fictícia em reais. |
| Medição semanal | `measures.{response,priorities,kanban,patio,closure}`. Cada entrada usa `{state, done, total}`. `count` é medição conhecida. `missing` desabilita a contribuição. |
| Estoques no corte | `stageCounts` segue a ordem de `stages`. `overdue` é o total de contatos acima de 60 minutos úteis. `openPriorities` é o subconjunto vencido e aberto da coorte de prioridades devidas na semana. `patioLate` e `aftercareLate` são pendências. `null` indica indisponível. |
| Volumes de contexto | `channels` é `[Google, Meta, outros e origem desconhecida]`, `calls` é `[recebidas, atendidas, efetuadas]`, mais `speedAvg`, `quotes`, `booked`, `linkedBookings`, `value`. Valores não observados usam `null` quando aplicável. |
| Sinais de relacionamento | `scoreFeedback` de 1 a 5 ou `null`, `feedbackNote`, `ownerSignal`, `criticalFailure`, `cancel` e `lastNote`. |
| Intervenção | `id`, `client`, `alert`, `date`, `due`, `closed`, `diagnosis`, `source`, `reason`, `text`, `role`, `status`, `evidence`. Na edição da demo, criação e fechamento usam o fim da última semana fictícia. |

- A média da carteira usa apenas oficinas com nota. A comparação semanal exibe a diferença entre médias com uma casa decimal. Mudanças por oficina só usam pares com nota nas duas semanas. Recuperadas passam de uma faixa inferior para Saudável. O gráfico usa eixo de 0 a 100. A distribuição considera toda a carteira. O percentual de saudáveis considera as oficinas com nota.
- A demanda soma as categorias de origem. Uma atribuição ausente fica em categoria própria na produção. Ligações não atendidas = recebidas menos atendidas, no mesmo universo. Ligações feitas são independentes. O percentual de contatos da semana que agendaram usa contatos distintos com vínculo a um agendamento divididos pelos contatos da mesma coorte. Agendamentos criados podem decorrer de contatos anteriores. Fixe uma data de corte para maturação dessa comparação.
- Valor registrado depende de confirmação no registro do serviço. Para atribuir uma venda ao Google ou à Meta, confirme a identidade e o vínculo entre origem, contato e serviço. Preserve origem desconhecida. Informe separadamente orçamento enviado, serviço concluído e pagamento confirmado.
- No relatório, ações registradas e concluídas são contadas por suas datas dentro da semana. As pendentes estavam abertas no corte. Sinais frequentes são agrupados por tipo. As próximas prioridades usam as três primeiras ocorrências ativas da fila. **Baixar resumo** gera texto até o recorte selecionado.
- A demo usa quatro semanas fictícias de outubro e novembro de 2026. Editar a última semana muda as métricas e os sinais no navegador. Volumes auxiliares e semanas anteriores permanecem conforme a base fictícia. O armazenamento `engrena-customer-success-demo-v2` carrega intervenções da v1 se disponíveis e recalcula os indicadores com o modelo novo. As edições de métricas e os alertas calculados da v1 não são migrados, pois usam outra estrutura.

## 6. Fontes e validação para produção

| Fonte a confirmar com a Engrena | Contrato mínimo e validação |
| --- | --- |
| Cliente e contrato | Oficina, unidade, contrato vigente, plano, recursos, fuso, agenda útil, início e fim e mensalidade em centavos. |
| Conversas e telefonia | IDs de conversa, oportunidade, entrada, autor humano ou IA, transferência, resposta, horário e status. Valide como reconhecer resposta útil. Na telefonia, use ID e direção da chamada, horários e estado final. |
| Kanban | IDs e configuração de funil e etapas por oficina, ID da oportunidade, histórico de card com instante e referência à evidência. Parta de mapa de etapas versionado por funil. Se só houver retrato atual, inicie a coleta a partir dessa disponibilidade. |
| Prioridades e orçamentos | Área, tipo, chave da obrigação, oportunidade e conversa, abertura, vencimento, conclusão, responsável e evidência. Reaproveite o ID da prioridade ou derive uma chave canônica documentada quando o próprio sistema gerar representações múltiplas. O envio de orçamento exige evento ou evidência na conversa. |
| Agenda e serviço | ID do agendamento, oportunidade, criação, data marcada, alterações e desfecho com horário. Para fechamento, fonte independente de execução, registro de serviço, valor, moeda e instante do lançamento. Usar somente ordens preenchidas como base mascara serviços executados sem registro. |
| Pós-venda e satisfação | Agendamento do envio, elegibilidade, ID da automação, tentativa e retorno do provedor. Separe envio aceito de entrega confirmada. Satisfação precisa de nota, data e motivo. Incidentes e intenções de cancelar têm origem e responsável. |

1. Reproduza a demonstração e verifique a paridade das fórmulas. Em seguida, confirme APIs, eventos, exportações e permissões. A inspeção de interface confirmou o fluxo. A disponibilidade de histórico, timestamps, identificação de resposta útil e confirmação de desfecho permanece por verificar.
2. Persista eventos e resumos versionados por `(oficina, unidade, semana, versão_da_regra)`. Registre instante do fato, instante de ingestão, deduplicação e estado de cobertura por fonte. Um feed incompleto deve reduzir cobertura. Correções tardias exigem revisão versionada do recorte.
3. Priorize Conversas, Prioridades e Kanban para validar os três maiores pesos. Em seguida, complete Agenda e Pátio, Fechamentos e Pós-venda. Compare cada agregado com casos reais autorizados. Para cada lacuna, escolha coleta manual auditável ou **Sem base** até que a fonte esteja comprovada.
4. Libere a versão real em acesso interno. Aplique autorização por oficina, unidade e perfil, mínimo necessário nos relatórios, trilha de auditoria e controle de concorrência na atualização de ações. Mantenha conversas e credenciais fora de logs, exportações públicas e do código da demo.
5. Calibre pesos, metas, prazos e gatilhos após o primeiro ciclo com dados reais. Antes de adotar o novo fluxo na rotina, alinhe o guia operacional aos sinais de ações comerciais e coerência do Kanban. Preserve a distinção entre satisfação de 1 a 5 e nota operacional de 0 a 100.

## 7. Reproduzir e testar

Abra a [demonstração pública](https://cristianlf23.github.io/engrena-customer-success-demo/) ou baixe o [HTML autônomo](engrena/customer-success/output/dashboard/Dashboard%20Customer%20Success%20Engrena.html). O modelo vive em [`model.js`](engrena/customer-success/source/dashboard/model.js) e a interface em [`app.js`](engrena/customer-success/source/dashboard/app.js). Na raiz do repositório, execute `node engrena/customer-success/source/dashboard/build.cjs` para regenerar o HTML.

Na semana fictícia de 16 a 22 de novembro, as notas são Atlas 100, Horizonte 78, Impulso 43, Rota 100 e Circuito 99. Ponto e Eixo ficam **Sem base**. Nexo fica **Não se aplica**. A média é **84**, com 5 oficinas pontuadas, 3 saudáveis, 11 alertas ativos, 7 respostas de satisfação e R$ 5.950 em mensalidades de risco alto.

| Caso de aceitação | Resultado esperado |
| --- | --- |
| Todos os indicadores válidos, sem execução | Nota 0, Crítico, cobertura 100%. |
| Todas as metas atingidas nas medições válidas | Nota 100 com a cobertura correspondente, desde que cumpra a regra mínima. |
| Prioridades indisponíveis e demais fontes válidas | Sem base, cobertura 70%. `0/0` confirmado em Prioridades permite pontuar pelas demais fontes. |
| Apenas quatro casos de resposta | Sem base. |
| Duas prioridades abertas de dez devidas, depois três de dez | Com duas não há sinal de atraso comercial. Com três, sinal ativo. |
| Fonte de uma pendência ativa fica indisponível | Alerta A verificar. Após evidência de execução ou recuperação da base, recalcule. |
| Uma proposta aparece no card e em Prioridades | O adaptador deve gerar um único registro de obrigação. Valide com fonte real. |
| Ação resolvida sem evidência | O formulário impede o encerramento. |
| Editar, recarregar e consultar semana anterior | O navegador recupera a simulação. O histórico fictício preserva as semanas anteriores. |
| Navegar em desktop e mobile | Todas as seções da oficina funcionam. O filtro por área abre o detalhe correto e o relatório exporta a escala de 0 a 100. |
