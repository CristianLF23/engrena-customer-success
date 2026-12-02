const Schedule = (() => {
  const today = '2026-12-02';
  const onboardingPlan = [
    { group: 'Dia 1 · Alinhar', offset: 0, items: [
      ['d1-profile', 'Confirmar os dados da oficina', 'Confirme serviços, endereço, horários, responsáveis, contas, canais e orçamento de anúncios.'],
      ['d1-goals', 'Combinar as metas iniciais', 'Defina as metas de uso da plataforma e a frequência de acompanhamento.'],
      ['d1-baseline', 'Registrar o ponto de partida', 'Registre os últimos sete dias disponíveis e liste acessos e dados que faltam.'],
    ] },
    { group: 'Dias 2 e 3 · Implantar e treinar', offset: 2, items: [
      ['d3-setup', 'Conferir acessos e configurações', 'Valide caixa de entrada, agenda, IA, pós-venda, rastreamento e anúncios aplicáveis.'],
      ['d3-training', 'Treinar e testar a operação', 'Simule conversa, orçamento, agenda e registro de serviço com a equipe. Teste as automações ativas.'],
      ['d3-demand', 'Validar o caminho dos contatos', 'Confirme os canais de entrada, o responsável pelo atendimento e como o retorno chega à Engrena.'],
    ] },
    { group: 'Dia 7 · Auditar', offset: 6, items: [
      ['d7-audit', 'Revisar as pendências urgentes', 'Confira caixa de entrada, agenda e registros. Identifique se a causa é processo, demanda ou falha técnica.'],
      ['d7-action', 'Combinar a primeira correção', 'Registre o achado, o responsável, o prazo e a data para conferir a ação.'],
    ] },
    { group: 'Dia 14 · Corrigir', offset: 13, items: [
      ['d14-review', 'Conferir a correção do Dia 7', 'Compare o mesmo indicador ou repita o teste no ponto corrigido.'],
      ['d14-plan', 'Registrar a comprovação ou o novo plano', 'Confirme a causa das pendências que continuam. Acione treinamento, tráfego ou suporte e marque nova verificação.'],
    ] },
    { group: 'Dia 30 · Validar', offset: 29, items: [
      ['d30-results', 'Apresentar resultados e validar a rotina', 'Compare resultados com o ponto de partida e peça à equipe que demonstre a rotina essencial.'],
      ['d30-csat', 'Enviar a pesquisa pós-onboarding', 'Ao encerrar a implantação, envie o formulário ao responsável pelo canal combinado. Registre o envio e acompanhe a resposta de CSAT.'],
      ['d30-priority', 'Combinar a próxima prioridade', 'Registre a prioridade e seu responsável. Se houver bloqueio da implantação, agende nova validação.'],
    ] },
  ];

  const postPlan = [
    { group: 'Semana 1', offset: 0, items: [
      ['w1-1', 'Entregar os criativos do mês', 'Entregue os criativos previstos para o mês.'],
      ['w1-2', 'Ajustar campanhas para o mês', 'Alinhe as campanhas com a comunicação do mês.'],
      ['w1-3', 'Atualizar os valores dos produtos no Google Ads', 'Atualize os preços dos produtos anunciados.'],
      ['w1-4', 'Ajustar os sites para a comunicação do mês', 'Confira se os sites refletem a comunicação planejada para o mês.'],
      ['w1-5', 'Analisar o dashboard', 'Revise os indicadores e registre os pontos de atenção da carteira.'],
    ] },
    { group: 'Semana 2', offset: 7, items: [
      ['w2-1', 'Analisar as métricas da Semana 1', 'Revise os indicadores e o desempenho observado na semana anterior.'],
      ['w2-2', 'Ajustar anúncios e sites conforme as métricas', 'Aplique os ajustes indicados pelos resultados da semana anterior.'],
      ['w2-3', 'Analisar o uso da plataforma', 'Revise em profundidade as conversas, as movimentações e os pontos de atenção no uso.'],
      ['w2-4', 'Propor soluções e alinhar com a oficina', 'Analise o dashboard, proponha soluções e faça a reunião de alinhamento e tira-dúvidas.'],
    ] },
    { group: 'Semana 3', offset: 14, items: [
      ['w3-1', 'Agendar a reunião da Semana 4', 'Envie a mensagem de agendamento e peça os dados que a oficina precisa trazer para a reunião.'],
      ['w3-2', 'Verificar as correções da Semana 2', 'Analise o dashboard e confirme se os problemas levantados foram resolvidos.'],
    ] },
    { group: 'Semana 4', offset: 21, items: [
      ['w4-1', 'Definir a estratégia do próximo mês', 'Na reunião ou conversa, alinhe promoções, preços e demais estratégias. Colha o feedback sobre a plataforma.'],
      ['w4-2', 'Definir e registrar as metas de uso', 'Combine as metas do próximo mês e registre cada alvo no dashboard da oficina.'],
      ['w4-3', 'Construir os criativos do próximo mês', 'Produza os criativos de acordo com a estratégia combinada.'],
    ] },
  ];

  const parse = value => new Date(`${value}T00:00:00Z`);
  const addDays = (value, amount) => {
    const date = parse(value);
    date.setUTCDate(date.getUTCDate() + amount);
    return date.toISOString().slice(0, 10);
  };
  const isDone = task => Boolean(task.doneAt || task.notApplicable);

  function create(client, start = today) {
    return { clientId: client.id, start, completedAt: null, cycleStart: null, pastCycles: [], taskState: {}, info: {} };
  }

  function expand(steps, phase, start, states) {
    return steps.flatMap(({ group, offset, items }) => items.map(([id, title, detail], position) => {
      const taskId = `${phase}-${id}`;
      const entry = states[taskId] ?? {};
      const owner = entry.owner || 'Engrena';
      return { id: taskId, title, detail, phase, group, owner, blocker: entry.blocker || owner, order: offset + position,
        due: entry.due || addDays(start, offset + (phase === 'post' ? position : 0)),
        status: entry.status || 'open', doneAt: entry.doneAt || null, notApplicable: Boolean(entry.notApplicable), note: entry.note ?? '' };
    }));
  }

  function tasks(record) {
    if (!record) return [];
    return [...expand(onboardingPlan, 'onboarding', record.start, record.taskState),
      ...(record.completedAt ? expand(postPlan, 'post', record.cycleStart || addDays(record.completedAt, 1), record.taskState) : [])];
  }

  function ordered(items) { return [...items].sort((a, b) => a.due.localeCompare(b.due) || a.order - b.order || a.id.localeCompare(b.id)); }

  function buckets(taskList, on = today) {
    const sunday = addDays(on, (7 - parse(on).getUTCDay()) % 7);
    const list = ordered(taskList.filter(task => !isDone(task)));
    return { overdue: list.filter(task => task.due < on), today: list.filter(task => task.due === on),
      week: list.filter(task => task.due > on && task.due <= sunday) };
  }

  function summary(record, on = today) {
    const phase = record?.completedAt ? 'post' : 'onboarding';
    const list = tasks(record).filter(task => task.phase === phase);
    const open = ordered(list.filter(task => !isDone(task)));
    const stage = open[0]?.group || (phase === 'post' ? 'Ciclo concluído' : 'Pronto para concluir');
    return { phase, stage, next: open.find(task => task.due >= on) ?? null, overdue: buckets(open, on).overdue,
      corrections: open.filter(task => task.status === 'correction'),
      done: list.length - open.length, total: list.length, tasks: list };
  }

  function updateTask(record, taskId, patch) {
    if (!tasks(record).some(task => task.id === taskId)) return record;
    return { ...record, taskState: { ...record.taskState, [taskId]: { ...record.taskState[taskId], ...patch } } };
  }

  function closeOnboarding(record, on = today) {
    if (!record || record.completedAt || tasks(record).some(task => !isDone(task))) return null;
    return { ...record, completedAt: on, cycleStart: addDays(on, 1) };
  }

  function startCycle(record, on = today) {
    if (!record?.completedAt || summary(record, on).done !== postPlan.reduce((sum, group) => sum + group.items.length, 0)) return null;
    const activeTasks = tasks(record).filter(task => task.phase === 'post');
    return { ...record, cycleStart: addDays(on, 1), pastCycles: [...(record.pastCycles ?? []), { start: record.cycleStart, tasks: activeTasks }],
      taskState: Object.fromEntries(Object.entries(record.taskState).filter(([id]) => id.startsWith('onboarding-'))) };
  }

  function impact(baseScore, overdue) {
    const counts = { Engrena: 0, Oficina: 0, Pendente: 0 };
    for (const task of overdue) counts[task.blocker === 'Pendente' ? 'Pendente' : task.blocker === 'Oficina' ? 'Oficina' : 'Engrena']++;
    const eligible = ordered(overdue).filter(task => task.blocker === 'Engrena' || task.blocker === 'Oficina').slice(0, 6);
    const points = { Engrena: 0, Oficina: 0 };
    for (const task of eligible) points[task.blocker] += 3;
    const penalty = points.Engrena + points.Oficina;
    return { base: baseScore, score: baseScore == null ? null : Math.max(0, baseScore - penalty), penalty, counts, points };
  }

  function seed(clients) {
    return Object.fromEntries(clients.map((client, index) => {
      const start = ['2026-10-27','2026-11-12','2026-11-26','2026-10-20','2026-10-28','2026-11-19','2026-10-17','2026-11-18'][index] ?? today;
      let record = create(client, start);
      record.info = { contact: client.owner, objective: index % 2 ? 'Acompanhar os retornos de orçamento' : 'Melhorar o registro dos atendimentos' };
      const completedDays = [29, 6, 2, 29, 29, 6, 29, 6][index] ?? -1;
      for (const task of tasks(record)) {
        if (task.due <= addDays(start, completedDays)) record = updateTask(record, task.id, { doneAt: task.due, status: 'done' });
      }
      if (completedDays === 29) {
        record = closeOnboarding(record, addDays(start, 29));
        record.survey = { sent: record.completedAt, rating: index === 3 ? 3 : index === 4 ? 4 : 5,
          reason: index === 3 ? 'A equipe ainda precisa de apoio para organizar os retornos.' : 'A rotina ficou mais clara para a equipe.' };
        for (const task of tasks(record).filter(item => item.phase === 'post' && item.due < today)) {
          if (task.id === 'post-w1-3' && index === 3) record = updateTask(record, task.id, { blocker: 'Oficina', note: 'Aguardando a confirmação dos preços.' });
          else if (task.id === 'post-w1-4' && index === 0) record = updateTask(record, task.id, { blocker: 'Engrena' });
          else record = updateTask(record, task.id, client.plan === 'Assessoria' && task.id === 'post-w2-3' ?
            { notApplicable: true, status: 'not_applicable' } : { doneAt: task.due, status: 'done' });
        }
      }
      if (index === 2) record = updateTask(record, 'onboarding-d3-setup', { doneAt: null, status: 'open', blocker: 'Engrena', note: 'A validação do rastreamento ainda precisa ser concluída.' });
      if (index === 1) record = updateTask(record, 'onboarding-d14-plan', { blocker: 'Oficina', note: 'Aguardando a escolha do responsável na oficina.' });
      if (index === 7) record = updateTask(record, 'onboarding-d14-review', { blocker: 'Pendente', note: 'A causa do atraso precisa ser confirmada.' });
      return [client.id, record];
    }));
  }

  return { today, onboardingPlan, postPlan, create, seed, tasks, updateTask, summary, buckets, closeOnboarding, startCycle, impact };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Schedule;
