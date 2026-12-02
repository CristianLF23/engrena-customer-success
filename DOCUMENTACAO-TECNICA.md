# Dashboard de Customer Success da Engrena

Plano de implementação e referência da demonstração com dados fictícios. Revisão de 2 de dezembro de 2026.

## 1. Fluxo observado no ChatEngrena

Em **Conversas › Todas as Conversas**, o atendente acessa a caixa de entrada, as filas de conversas abertas, próprias ou sem atribuição e as opções de Kanban, Orçamentos e Agendamentos. A conversa concentra o atendimento e o envio de orçamento. A IA pode responder e agendar conforme a configuração. A equipe envia orçamentos de serviço. A cotação de pneus pela IA depende de estoque integrado.

O **Kanban** mostra onde cada oportunidade está. A IA movimenta os cards automaticamente. No funil consultado, as etapas eram **Mensagem Inicial**, **Envio de Orçamento**, **Follow Up**, **Recuperação**, **Negociação**, **Agendamento Realizado** e **Cliente Fechado**. A nota usa evidências da conversa, da agenda e do registro do serviço. A movimentação e a permanência dos cards ficam fora do cálculo.

**Prioridades** reúne as obrigações que pedem ação. A tela permite alternar **Equipe** e **Minhas**, filtrar por **Atendimento**, **Pátio** e **Pós-venda** e identificar itens atrasados ou sem responsável. Uma proposta visível no Kanban e em Prioridades gera, quando exige ação humana, uma única obrigação comercial. O **pós-venda automático** tem peso zero. Quando houver atraso, o alerta encaminha a conferência da automação à Engrena.

## 2. Abas da demonstração

| Área | Conteúdo e uso |
| --- | --- |
| Visão geral | Saúde geral da carteira, ranking da menor para a maior nota, tarefas de hoje, WhatsApp, implantações em andamento e volume de atendimento. |
| Saúde da carteira | Lista de clientes com filtros e acesso ao detalhe. A nota, a etapa, os atrasos por responsável e a próxima tarefa ficam na mesma linha. |
| Ficha da oficina | Status do WhatsApp no topo, nota, botão Ver histórico, pendências por responsável, verificações prioritárias e gavetas de Conversas, Agenda e pátio e Resultados. Também há áreas de Cronograma, Metas, Anúncios e Prioridades. |
| Tarefas | Filas de tarefas vencidas, de hoje e dos próximos dias da semana. Atualização de status, prazo, responsável e atribuição do atraso. |
| WhatsApp | Retornos de relacionamento aguardando a oficina ou a Engrena. A demonstração registra a resolução localmente. |
| Conexões | Status do WhatsApp por oficina, final do número, filtro por status e atalho para o perfil. Desconectados aparecem primeiro. |
| Anúncios | Métricas consolidadas por cliente e filtro por canal. A ficha da oficina abre a tabela e o seletor de campanhas. |
| Prioridades | Fila consolidada de Customer Success. Filtra por área, oficina, gravidade, tipo e situação e permite abrir a oficina no detalhe. |
| Relatórios | Resumo semanal, variações, recuperação, intervenções, sinais recorrentes, satisfação e risco. Permite imprimir e baixar texto. |

### Conexões de WhatsApp

- A demo usa um cadastro fictício por oficina em `connectionSeed`. A lista e a ficha consultam a mesma função `whatsappConnection`. O número aparece apenas pelos quatro dígitos finais. Oficinas sem vínculo exibem **Sem número cadastrado** na lista e **WhatsApp desconectado** na ficha. A conexão é independente dos retornos pendentes e do período dos indicadores.
- Na implantação, obtenha o número vinculado e o status da sessão da integração de WhatsApp do ChatEngrena por identificador da oficina. Mostre falhas de consulta como status indisponível até que a fonte confirme a conexão.

### Cronograma e saúde da conta

- `schedule.js` cria automaticamente a ficha e os marcos do Dia 1, Dias 2 e 3, Dia 7, Dia 14 e Dia 30. A etapa exibida é o primeiro marco com tarefa pendente. A tarefa vencida mais antiga é destacada. A próxima é a primeira pendência com prazo de hoje em diante.
- Ao concluir ou dispensar explicitamente as tarefas de implantação, conclua o onboarding para liberar a rotina das quatro semanas. A Semana 1 contém cinco tarefas, incluindo a análise do dashboard. A Semana 2 tem quatro tarefas de análise, ajustes e alinhamento. A Semana 3 tem duas tarefas de reunião e verificação. A Semana 4 tem três tarefas de estratégia, metas e produção de criativos. `postPlan` transcreve as atividades por semana. O próximo ciclo pode ser iniciado quando o anterior estiver resolvido, com arquivo local das tarefas.
- O Cronograma abre na fase atual. **Onboarding** reúne a ficha, os marcos e, após o encerramento, o registro da pesquisa. **Rotina mensal** reúne o ciclo ativo, os ciclos anteriores e um atalho para a aba **Metas**.
- As tarefas vencidas continuam no estoque até resolução. A ordem usa prazo, sequência do roteiro e identificador. O responsável por executar pode ser diferente de quem precisa resolver o atraso. Use Engrena, Oficina ou A verificar para atribuição. A demo usa 2 de dezembro de 2026 como data da agenda. A semana de indicadores é selecionada separadamente.
- A saúde da conta na semana mais recente usa a nota operacional dos nove critérios, com desconto de três pontos por tarefa vencida ou em correção atribuída à Engrena ou à oficina, até 18 pontos. Cada tarefa entra uma vez, mesmo quando está vencida e em correção. Entram no desconto até seis tarefas, com prioridade para os prazos mais antigos. A nota ajustada tem piso zero. O quadro de pendências reúne tarefas vencidas, em correção e de hoje por responsável, incluindo atribuições a confirmar.
- A saúde geral é a média aritmética das notas das oficinas com nota calculável no período, incluindo zero, arredondada para o inteiro mais próximo. Os anéis usam as faixas de 0 a 59 (crítico), 60 a 84 (atenção) e 85 a 100 (saudável). O histórico do perfil usa a nota operacional semanal. As verificações mostram primeiro os três critérios com maior impacto na nota e indicam a ação, o número de casos no prazo e a meta.
- **Resolver** registra a conclusão da verificação por oficina, semana de indicadores e critério. A verificação aparece em **Resolvidas** com a data simulada e pode ser reaberta. O registro fica no navegador. A nota é recalculada a partir dos indicadores da oficina.
- A nota individual da pesquisa de onboarding é registrada a partir da primeira resposta de 1 a 5. O CSAT percentual é a quantidade de notas 4 ou 5 dividida pelo total de respostas válidas. A demo mostra o CSAT de onboarding e o das avaliações semanais em linhas próprias.

### Metas da oficina

- Cada meta tem identificador, tipo, unidade, início, fim, alvo numérico e resultado manual opcional. Os cartões mostram quantidades no formato **3 de 10** e tempo de resposta em minutos. As metas são armazenadas no navegador. Metas antigas em percentual ficam com o objetivo em aberto até a redefinição em quantidade. Seus valores antigos ficam registrados em `previousRate` caso outra meta seja salva antes da redefinição.
- As quantidades estabelecem um mínimo. Tempo médio de resposta estabelece um limite máximo em minutos. O preenchimento da barra é o resultado dividido pelo alvo para quantidades e o alvo dividido pelo resultado para tempo de resposta. A barra fica completa quando a condição de sucesso é atendida, inclusive para metas ou resultados iguais a zero.
- Um resultado manual tem prioridade. O cálculo automático usa semanas completas que cobrem exatamente o período e com dados disponíveis. Volumes são somados. Para indicadores de prazo, some as ocorrências que cumpriram o critério. Tempo médio usa uma semana, pois a demo não contém a base necessária para combinar médias. Agendamentos fechados usam registro manual. A barra fica sem preenchimento quando falta resultado ou objetivo.

### Anúncios e atendimento

- `ads.js` contém campanhas fictícias por cliente, canal e semana. Um filtro de campanha mostra os mesmos indicadores daquele recorte. Taxa de conversão = conversões por clique. CTR = cliques por impressão. CPA = investimento por conversão. Calcule os consolidados a partir das somas dos numeradores e denominadores. Conta vazia ou divisão por zero aparece indisponível.
- O painel de atendimento consolida conversas recebidas, orçamentos enviados, agendamentos criados e ligações recebidas e atendidas. Cada total informa quantas oficinas têm o dado no recorte. Use Ver dados por oficina para comparar os volumes lado a lado. Na visão da oficina, abra as gavetas de Conversas, Agenda e pátio e Resultados para ver os detalhes. Antes de implementar com dados reais, confirme a diferença entre agendamento criado e agendamento creditado, os estados de cada chamada e a cobertura de cada integração.

Na versão com dados reais, cada pendência deve mostrar prazo, responsável, área, origem e atalho para a conversa, card ou registro autorizado. Uma pendência sem responsável continua elegível. A demonstração apresenta agregados e sinais fictícios por oficina; ela não contém conversas, cards individuais ou dados reais.

## 3. Saúde operacional de 0 a 100

| Bloco | Critério no modelo | Peso | Meta inicial | Denominador e evidência para pontuar |
| --- | --- | ---: | ---: | --- |
| Conversas · 30 | `firstReply` Primeira resposta humana | 30 | 85% | Conversas que exigem resposta humana desde a entrada. Conta a primeira resposta útil em até 15 minutos úteis. |
| Prioridades comerciais · 35 | `quoteSent` Orçamentos enviados | 12 | 90% | Propostas prontas para envio manual com prazo no período. Conta o envio identificado na conversa no prazo, com referência à proposta. |
| Prioridades comerciais · 35 | `followUp` Retornos de orçamento | 10 | 85% | Retornos humanos com prazo após orçamento enviado. Conta o retorno útil registrado na conversa até a data combinada. |
| Prioridades comerciais · 35 | `recovery` Recuperação de oportunidades | 7 | 80% | Tarefas de recuperação atribuíveis à equipe e devidas no período. Conta tentativa prevista e registrada até o vencimento. |
| Prioridades comerciais · 35 | `negotiation` Retornos de negociação | 6 | 85% | Compromissos de negociação que exigem ação humana e têm prazo. Conta a ação cumprida ou renegociada com o cliente até o prazo original. |
| Agenda e pátio · 20 | `attendance` Presença ou falta registrada | 11 | 95% | Visitas previstas que chegaram ao horário marcado e pedem baixa humana. Conta presença ou falta registrada até o fim do dia útil da visita. |
| Agenda e pátio · 20 | `reschedule` Reagendamentos confirmados | 9 | 90% | Reagendamentos que cabem à equipe e têm prazo acordado. Conta nova data confirmada e registrada nesse prazo. |
| Serviços concluídos · 15 | `serviceRecord` Serviços executados lançados | 9 | 90% | Serviços cuja execução foi confirmada por fonte independente. Conta lançamento até o fim do dia útil seguinte à execução. |
| Serviços concluídos · 15 | `serviceValue` Lançamentos com serviço e valor | 6 | 90% | Mesma base de serviços executados. O lançamento ganha pontos adicionais quando também tem serviço, valor e vínculo com a fonte até o mesmo prazo. O numerador é um subconjunto dos lançados no prazo. |

O indicador mede trabalho que depende da equipe. As conversas transferidas pela IA ficam fora do critério de primeira resposta, que considera apenas os casos humanos desde a entrada. Respostas e cotações de pneus resolvidas integralmente pela IA, agendamentos automáticos, entregas automáticas e movimentações do Kanban ficam fora da pontuação. Satisfação de 1 a 5, risco de cancelamento, falhas técnicas, volume de anúncios e valor registrado são acompanhados separadamente.

### Fórmula e qualidade da base

- Com fonte íntegra e ao menos cinco casos elegíveis, `taxa_pct = 100 × executados ÷ elegíveis`. A contribuição é `peso × min(taxa_pct ÷ meta_pct, 1)`.
- Fonte indisponível ou amostra de um a quatro casos mantém o peso aplicável, exclui o critério da soma de pesos válidos e reduz a cobertura. Zero oportunidades **comprovadas** ou recurso confirmado fora do escopo exclui o peso aplicável. Na demo, `count` com `0/0` representa zero oportunidades. Na integração real, registre também o motivo de exclusão.
- `cobertura_pct = 100 × soma dos pesos válidos ÷ soma dos pesos aplicáveis`. Base sem peso aplicável tem cobertura de 0% na demo. A nota exige cobertura mínima de 70%, pelo menos dois blocos com peso válido e pelo menos metade do peso aplicável válido em cada bloco de Conversas e Prioridades comerciais que se aplique. Assessoria sem ChatEngrena aparece como **Não se aplica**.
- `nota = arredondar(100 × soma das contribuições ÷ soma dos pesos válidos)`. Classifique pela nota arredondada. **85 a 100** é Saudável, **60 a 84** é Atenção e **0 a 59** é Crítico. O estado **Sem base** tem nota nula. Uma nota de 0 exige base válida e zero execução nos indicadores computados.
- `perda_do_critério = (peso − contribuição) × 100 ÷ soma dos pesos válidos`. Calcule somente quando a nota existir e o critério for válido. A soma das perdas, antes de arredondar, equivale a 100 menos a nota bruta. O painel mostra uma casa decimal por perda e destaca a maior. O teto do bloco na nota é `peso válido do bloco × 100 ÷ soma dos pesos válidos`. Com cobertura parcial esse teto pode diferir do peso original. Compare semanas considerando a cobertura e a versão do cálculo.

**Exemplo da demonstração.** A oficina Horizonte respondeu no prazo em 35 de 50 conversas elegíveis, ou 70%. A meta é 85% e o peso é 30. O critério gera `30 × (70 ÷ 85) = 24,71` pontos. Com todos os pesos válidos, a perda é de 5,29 pontos. Os quatro blocos somam 24,71, 23,38, 17,34 e 11,21 pontos. A nota exibida é **77 de 100**. Revise os 15 casos fora do critério na fila do atendimento humano.

### Janelas e unidades

- Semana e dias úteis seguem o fuso, os horários e os feriados da oficina. Nas conversas elegíveis, o relógio de primeira resposta humana começa na entrada e pausa fora do expediente configurado. Os prazos da tabela são parâmetros iniciais a confirmar antes da produção. Tarefas sem prazo conhecido ficam a verificar, sem vencimento inventado. Se a equipe aguarda o cliente, considere somente ações já devidas. Falhas da automação com impacto comprovado no acesso da equipe exigem registrar o intervalo e a cobertura afetada.
- Use a data de vencimento da obrigação para alocar o caso na semana, inclusive se ele abriu antes. Conte atraso como falta de execução no prazo daquela semana. Um fechamento tardio resolve o estoque em aberto na data em que ocorreu. O caso original permanece fora do prazo. O Kanban usa apenas o retrato do quadro para contexto.
- Identifique cada evento por origem e ID para processar repetições uma vez. Para obrigações use `(oficina, unidade, tipo, entidade, ocorrência)` ou um identificador estável. Uma proposta pronta para envio cria uma obrigação de envio. Depois de enviada, um retorno só vira nova obrigação quando houver ação e prazo próprios. Se o mesmo toque aparecer em Follow Up, Recuperação e Negociação, classifique pelo motivo que gerou a tarefa. Preserve o histórico de prorrogações e reaberturas.

## 4. Prioridades, intervenções e risco

| Sinal | Regra na demonstração | Gravidade e encaminhamento |
| --- | --- | --- |
| Intenção de cancelamento | Intenção explícita registrada | Crítica, Gestão da Engrena |
| Falha técnica | Falha crítica aberta | Alta, Suporte e implantação |
| Contato sem resposta | Pelo menos uma conversa aguardando ação humana há mais de 60 minutos úteis | Alta, Liderança da oficina |
| Insatisfação | Nota conhecida de até 3 de 5 | Alta, Customer Success |
| Prioridade comercial vencida | Base inteira conhecida, pelo menos cinco ações humanas devidas e mais de 20% delas vencidas e ainda abertas | Média, Liderança da oficina |
| Desfecho de pátio pendente | Pelo menos um agendamento com desfecho em atraso | Média, Liderança da oficina |
| Pós-venda automático a verificar | Pelo menos um envio automático previsto em atraso. Peso zero na nota. | Média, Suporte e implantação |

A demonstração consolida um alerta por oficina, tipo e semana. O registro da intervenção guarda problema, fonte, causa, ação, responsável e prazo. A conclusão requer evidência. A pendência de origem só fica **Normalizado** se a base confirmar a normalização. Quando faltar evidência, fica **A verificar**. Um alerta pode continuar ativo após a conclusão de uma intervenção. Na produção, preserve a ocorrência e a trilha de auditoria entre semanas, inclusive reaberturas. Mostre casos de atendimento individual só para perfis autorizados.

Em ordem, sem registro semanal o risco fica **Em avaliação**. Intenção de cancelar, falha crítica aberta ou alerta ativo de insatisfação indicam **Alto**. Outros alertas pendentes ou nota crítica indicam **Atenção**. Nota válida sem esses sinais, ou Assessoria com retorno registrado, indica **Baixo**. Os demais casos ficam **Em avaliação**. Mensalidade exposta soma o valor vigente dos contratos de risco alto. Ela mede a exposição da Engrena.

## 5. Dados, interface e relatório

| Dados de exemplo | Campos e interpretação |
| --- | --- |
| Oficina | `id`, `name`, `initials`, `plan`, `since`, `monthly`, `phase`, `owner`, `next`. `monthly` é a mensalidade fictícia em reais. |
| Medição semanal | `measures` contém as nove chaves da seção 3. Cada entrada usa `{state, done, total}`. `count` é medição conhecida. `missing` desabilita a contribuição. `groups` reúne os critérios nos blocos. |
| Estoques no corte | `stageCounts` segue a ordem de `stages`. `overdue` conta contatos aguardando ação humana acima de 60 minutos úteis. `openPriorities` é o subconjunto vencido e aberto das ações comerciais humanas devidas na semana. `patioLate` conta desfechos pendentes de registro pela equipe. `aftercareLate` conta envios automáticos pendentes de conferência. `null` indica indisponível. |
| Volumes de contexto | `channels` é `[Google, Meta, outros e origem desconhecida]`, `calls` é `[recebidas, atendidas, efetuadas]`, mais `speedAvg`, `quotes`, `booked`, `linkedBookings`, `value`. Valores não observados usam `null` quando aplicável. |
| Sinais de relacionamento | `scoreFeedback` de 1 a 5 ou `null`, `feedbackNote`, `ownerSignal`, `criticalFailure`, `cancel` e `lastNote`. |
| Intervenção | `id`, `client`, `alert`, `date`, `due`, `closed`, `diagnosis`, `source`, `reason`, `text`, `role`, `status`, `evidence`. Na edição da demo, criação e fechamento usam o fim da última semana fictícia. |

- A média da carteira usa apenas oficinas com nota. A comparação semanal exibe a diferença entre médias com uma casa decimal. Mudanças por oficina só usam pares com nota nas duas semanas. Recuperadas passam de uma faixa inferior para Saudável. O gráfico usa eixo de 0 a 100. A distribuição considera toda a carteira. O percentual de saudáveis considera as oficinas com nota.
- A demanda soma as categorias de origem. Uma atribuição ausente fica em categoria própria na produção. Ligações não atendidas = recebidas menos atendidas, no mesmo universo. Ligações feitas são independentes. O percentual de contatos da semana que agendaram usa contatos distintos com vínculo a um agendamento divididos pelos contatos da mesma coorte. Agendamentos criados podem decorrer de contatos anteriores. Fixe uma data de corte para maturação dessa comparação.
- Valor registrado depende de confirmação no registro do serviço. Para atribuir uma venda ao Google ou à Meta, confirme a identidade e o vínculo entre origem, contato e serviço. Preserve origem desconhecida. Informe separadamente orçamento enviado, serviço concluído e pagamento confirmado.
- No relatório, ações registradas e concluídas são contadas por suas datas dentro da semana. As pendentes estavam abertas no corte. Sinais frequentes são agrupados por tipo. As próximas prioridades usam as três primeiras ocorrências ativas da fila. **Baixar resumo** gera texto até o recorte selecionado.
- A demo usa quatro semanas fictícias de outubro e novembro de 2026 nos indicadores. Editar a última semana muda as métricas e os sinais no navegador. Volumes auxiliares e semanas anteriores permanecem conforme a base fictícia. `engrena-customer-success-demo-v3` estende o armazenamento local com novos clientes, fichas, tarefas, pesquisas, metas e retornos. As edições e intervenções existentes na versão v3 são preservadas.

## 6. Fontes e validação para produção

| Fonte a confirmar com a Engrena | Contrato mínimo e validação |
| --- | --- |
| Cliente e contrato | Oficina, unidade, contrato vigente, plano, recursos, fuso, agenda útil, início e fim e mensalidade em centavos. |
| Conversas e telefonia | IDs de conversa e oportunidade, horário de entrada, indicação de que a conversa exigiu ação humana desde a entrada, autor e horário da resposta e status. Defina e valide o que identifica resposta útil. Na telefonia, use ID e direção da chamada, horários e estado final. |
| Kanban | IDs e configuração de funil e etapas por oficina, ID da oportunidade e retrato do quadro. Use para dar contexto à jornada. O histórico de movimentação não entra no cálculo. |
| Prioridades e orçamentos | Área, tipo, chave da obrigação, oportunidade e conversa, abertura, vencimento, conclusão, responsável, tipo de executor e evidência. Reaproveite o ID da prioridade ou derive uma chave canônica documentada para representações múltiplas. O envio de orçamento exige evento ou evidência na conversa. |
| Agenda e serviço | ID do agendamento, oportunidade, criação, data marcada, alterações e desfecho com horário. Para fechamento, fonte independente de execução, registro de serviço, valor, moeda e instante do lançamento. Usar somente ordens preenchidas como base mascara serviços executados sem registro. |
| Pós-venda e satisfação | Agendamento do envio, elegibilidade, ID da automação, tentativa e retorno do provedor. Separe envio aceito de entrega confirmada. Satisfação precisa de nota, data e motivo. Incidentes e intenções de cancelar têm origem e responsável. |

1. Reproduza a demonstração e verifique a paridade das fórmulas. Em seguida, confirme APIs, eventos, exportações e permissões. A inspeção de interface confirmou o fluxo. A disponibilidade de histórico, timestamps, identificação de resposta útil e confirmação de desfecho permanece por verificar.
2. Persista eventos e resumos versionados por `(oficina, unidade, semana, versão_da_regra)`. Registre instante do fato, instante de ingestão, deduplicação e estado de cobertura por fonte. Um feed incompleto deve reduzir cobertura. Correções tardias exigem revisão versionada do recorte.
3. Priorize Conversas e Prioridades comerciais, que somam 65 pontos de peso. Em seguida, valide Agenda e Pátio e Serviços concluídos. Compare os indicadores com casos reais autorizados. Para cada lacuna, use coleta manual auditável ou **Sem base** até confirmar a fonte. Em paralelo, confira o pós-venda com os logs da automação.
4. Libere a versão real em acesso interno. Aplique autorização por oficina, unidade e perfil, mínimo necessário nos relatórios, trilha de auditoria e controle de concorrência na atualização de ações. Mantenha conversas e credenciais fora de logs, exportações públicas e do código da demo.
5. Calibre pesos, metas, prazos e gatilhos após o primeiro ciclo com dados reais. Alinhe o guia operacional à revisão das ações humanas. Use uma amostra de cada tipo de obrigação para validar elegibilidade, prazo, evidência e função responsável. Preserve a distinção entre satisfação de 1 a 5 e nota operacional de 0 a 100.

## 7. Reproduzir e testar

Abra a [demonstração pública](https://cristianlf23.github.io/engrena-customer-success-demo/) ou baixe o [HTML autônomo](engrena/customer-success/output/dashboard/Dashboard%20Customer%20Success%20Engrena.html). O modelo vive em [`model.js`](engrena/customer-success/source/dashboard/model.js) e a interface em [`app.js`](engrena/customer-success/source/dashboard/app.js). Na raiz do repositório, execute `node engrena/customer-success/source/dashboard/build.cjs` para regenerar o HTML.

Na semana fictícia de 16 a 22 de novembro, as notas são Atlas 100, Horizonte 77, Impulso 41, Rota 98 e Circuito 98. Ponto e Eixo ficam **Sem base**. Nexo fica **Não se aplica**. A média é **82,8**, com 5 oficinas pontuadas, 3 saudáveis, 11 alertas ativos, 7 respostas de satisfação e R$ 5.950 em mensalidades de risco alto.

| Caso de aceitação | Resultado esperado |
| --- | --- |
| Todos os indicadores válidos, sem execução | Nota 0, Crítico, cobertura 100%. |
| Todas as metas atingidas nas medições válidas | Nota 100 com a cobertura correspondente, desde que cumpra a regra mínima. |
| Prioridades indisponíveis e demais fontes válidas | Sem base, cobertura 65%. `0/0` confirmado nos quatro critérios de Prioridades permite pontuar pelas demais fontes. |
| Primeira resposta com quatro casos e demais blocos completos | Sem base com cobertura total de 70%, pois Conversas não atinge a cobertura mínima do bloco. |
| Alterar passagem de card ou estado do pós-venda, com as mesmas ações humanas | A nota e a cobertura continuam iguais. O aviso de pós-venda pode mudar. |
| Base de serviços lançados diferente da base de lançamentos completos | O formulário rejeita a edição. O numerador de completos deve ser menor ou igual ao de lançados. |
| Duas prioridades abertas de dez devidas, depois três de dez | Com duas não há sinal de atraso comercial. Com três, sinal ativo. |
| Fonte de uma pendência ativa fica indisponível | Alerta A verificar. Após evidência de execução ou recuperação da base, recalcule. |
| Uma proposta aparece no card e em Prioridades | O adaptador deve gerar um único registro de obrigação. Valide com fonte real. |
| Ação resolvida sem evidência | O formulário impede o encerramento. |
| Editar, recarregar e consultar semana anterior | O navegador recupera a simulação. O histórico fictício preserva as semanas anteriores. |
| Navegar em desktop e mobile | Todas as seções da oficina funcionam. O filtro por área abre o detalhe correto e o relatório exporta a escala de 0 a 100. |
