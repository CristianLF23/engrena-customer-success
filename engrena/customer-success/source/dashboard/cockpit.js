const shortDate = value => value ? new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', timeZone: 'UTC' })
  .format(new Date(`${value}T12:00:00Z`)).replace('.', '') : '';
const percentage = value => value == null ? 'n/d' : `${decimal(value)}%`;
const adMoney = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const cost = cents => cents == null ? 'n/d' : adMoney.format(cents / 100);
const figures = {
  pulse: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5h2m4 0h2"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8v4l2.7 1.7"/>',
  chat: '<path d="M20 11.5a7.5 7.5 0 0 1-11.3 6.5L4 20l1.5-4.7A7.5 7.5 0 1 1 20 11.5Z"/><path d="M9 12h.01m3 0h.01m3 0h.01"/>',
  conversion: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/><path d="M12 12h.01"/>',
  bars: '<path d="M3 20h18M6 16v-5m6 5V7m6 9V4"/>',
  wallet: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M3 10h18m-13 5h4"/>',
};
const figure = key => `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${figures[key]}</svg>`;
const profileButton = (client, section, label, css = 'quiet') => `<button type="button" class="${css}" data-action="client" data-value="${escapeHtml(client.id)}" data-section="${section}">${escapeHtml(label)}</button>`;

function accountHealth(client) {
  const schedule = Schedule.summary(scheduleRecords[client.id]);
  const flags = flaggedTasks(schedule);
  const data = Schedule.impact(client.adoption.value, index === CS.latest ? flags : []);
  const label = data.score == null ? client.adoption.label : healthLevel(data.score);
  return { ...data, label, schedule, flags };
}

function healthLevel(score) {
  return score >= 85 ? 'Saudável' : score >= 60 ? 'Atenção' : 'Crítico';
}

function compareHealth(a, b) {
  const left = accountHealth(a);
  const right = accountHealth(b);
  return (left.score ?? 101) - (right.score ?? 101) || right.flags.length - left.flags.length || a.name.localeCompare(b.name, 'pt-BR');
}

function flaggedTasks(schedule) {
  return [...new Map([...schedule.overdue, ...schedule.corrections].map(task => [task.id, task])).values()];
}

function responsible(task) { return task.blocker || task.owner || 'Pendente'; }

function delayBadges(overdue) {
  const counts = Schedule.impact(null, overdue).counts;
  const group = [['Engrena', 'Engrena', 'engrena'], ['Oficina', 'Oficina', 'office'], ['Pendente', 'A verificar', 'neutral']];
  return overdue.length ? `<span class="mini-tags">${group.filter(([key]) => counts[key]).map(([key, label, theme]) => `<span class="mini-tag ${theme}">${counts[key]} ${label}</span>`).join('')}</span>` : '<span class="help">Em dia</span>';
}

function dashboardTasks() {
  const pending = Object.values(catalog).flatMap(client => Schedule.summary(scheduleRecords[client.id]).tasks.map(task => ({ ...task, clientId: client.id })));
  return Schedule.buckets(pending);
}

function cockpitMetric(label, value, detail, icon, tone = 'blue', action = '', target = '') {
  const body = `<span class="metric-icon ${tone}">${figure(icon)}</span><span class="metric-label">${label}</span><strong>${value}</strong><small>${detail}</small>`;
  return action ? `<button type="button" class="cockpit-metric ${tone}" data-action="${action}" data-value="${target}">${body}</button>` : `<article class="cockpit-metric ${tone}">${body}</article>`;
}

function healthBadge(health) {
  const tone = moods[health.label] || 'neutral';
  if (health.score == null) return tag(health.label);
  return `<span class="health-chip ${tone}"><span class="health-ring" role="img" aria-label="${n(health.score)} de 100">
    <svg viewBox="0 0 52 52" aria-hidden="true"><circle class="ring-track" cx="26" cy="26" r="22"/><circle class="ring-value" cx="26" cy="26" r="22" pathLength="100" stroke-dasharray="${health.score} 100" transform="rotate(-90 26 26)"/></svg>
    <span aria-hidden="true">${n(health.score)}</span></span><span class="health-label">${escapeHtml(health.label)}</span></span>`;
}

function pendingByOwner(client, health) {
  const pending = [...health.flags, ...Schedule.buckets(health.schedule.tasks).today.filter(task => task.status !== 'correction')];
  const teams = [['Engrena', 'Engrena', 'engrena'], ['Oficina', 'Oficina', 'office'], ['Pendente', 'Responsável a confirmar', 'neutral']];
  const groups = teams.flatMap(([owner, label, tone]) => {
    const items = pending.filter(task => responsible(task) === owner);
    if (!items.length) return [];
    return [`<article class="owner-pending ${tone}"><h3>${label} <span>${items.length}</span></h3>
      <ul>${items.map(task => {
        const late = task.due < Schedule.today;
        const status = task.status === 'correction' ? (late ? 'Vencida e em correção' : 'Em correção') : late ? 'Vencida' : 'Hoje';
        return `<li>${button('task-edit', task.title, `${client.id}/${task.id}`, 'text-action')}
          <small class="${late ? 'urgent-text' : ''}">${status} · <time datetime="${escapeHtml(task.due)}">${shortDate(task.due)}</time></small>
          ${task.note ? `<small>${escapeHtml(task.note)}</small>` : ''}</li>`;
      }).join('')}</ul></article>`];
  });
  return `<section class="panel">${panelHead('Pendências por responsável', '', profileButton(client, 'cronograma', 'Ver cronograma'))}
    ${groups.length ? `<div class="inside owner-pending-grid">${groups.join('')}</div>` : '<p class="empty">Sem tarefas vencidas, em correção ou para hoje.</p>'}</section>`;
}

function compactTaskList(items) {
  return items.length ? `<ul class="compact-list">${items.map(task => {
    const client = catalog[task.clientId];
    return `<li><span class="row-symbol calendar-symbol">${figure('calendar')}</span><div><button type="button" class="text-action" data-action="task-edit" data-value="${escapeHtml(`${client.id}/${task.id}`)}">${escapeHtml(task.title)}</button><small>${escapeHtml(client.name)} · ${escapeHtml(responsible(task))}</small></div><time datetime="${escapeHtml(task.due)}">${shortDate(task.due)}</time></li>`;
  }).join('')}</ul>` : '<p class="empty">Nenhuma tarefa vence hoje.</p>';
}

function rankList(clients) {
  if (!clients.length) return '<p class="empty">Sem notas calculáveis para esta semana.</p>';
  return `<ol class="rank-list">${clients.map((client, index) => {
    const health = accountHealth(client);
    const overdue = health.schedule.overdue[0];
    const correction = health.schedule.corrections[0];
    const next = health.schedule.next;
    return `<li><span class="rank-place" aria-label="Posição ${index + 1}">${String(index + 1).padStart(2, '0')}</span><div class="rank-client">${profileButton(client, 'nota', client.name, 'text-action')}
      <small>${escapeHtml(health.schedule.stage)}</small>
      ${overdue ? `<small class="urgent-text">Vencida · ${escapeHtml(overdue.title)} · ${escapeHtml(responsible(overdue) === 'Pendente' ? 'A verificar' : responsible(overdue))}</small>` : ''}
      ${correction && correction.id !== overdue?.id ? `<small class="urgent-text">Em correção · ${escapeHtml(correction.title)}</small>` : ''}
      ${next ? `<small>Próxima · ${escapeHtml(next.title)} · ${shortDate(next.due)}</small>` : ''}</div>${healthBadge(health)}</li>`;
  }).join('')}</ol>`;
}

function comparisonBars(rows) {
  const maximum = Math.max(...rows.map(row => row.value), 1);
  return `<dl class="comparison-bars">${rows.map(row => `<div><dt>${escapeHtml(row.label)}</dt><dd><span class="bar-track" aria-hidden="true"><i class="${row.tone || ''}" style="width:${row.value * 100 / maximum}%"></i></span><strong>${n(row.value)}</strong></dd></div>`).join('')}</dl>`;
}

function satisfaction(list, select = client => client.row?.scoreFeedback) {
  const ratings = list.map(select).filter(rating => rating != null);
  const good = ratings.filter(rating => rating >= 4).length;
  return { good, total: ratings.length, rate: ratings.length ? 100 * good / ratings.length : null };
}

function cockpitOverview() {
  const clients = portfolio();
  const ranked = [...clients].sort(compareHealth);
  const work = dashboardTasks();
  const messages = whatsappItems();
  const byStatus = clients.map(accountHealth);
  const ratings = byStatus.filter(health => health.score != null);
  const average = ratings.length ? Math.round(ratings.reduce((sum, health) => sum + health.score, 0) / ratings.length) : null;
  const activeOnboarding = Object.values(catalog).filter(client => Schedule.summary(scheduleRecords[client.id]).phase === 'onboarding');
  const statuses = [
    { label: 'Crítico', tone: 'red' }, { label: 'Atenção', tone: 'amber' }, { label: 'Saudável', tone: 'green' },
    { label: 'Sem base', tone: 'slate' }, { label: 'Não se aplica', tone: 'light' },
  ].map(entry => ({ ...entry, value: byStatus.filter(item => item.label === entry.label).length }));
  const result = satisfaction(clients);
  const surveys = Object.values(scheduleRecords).map(record => record.survey).filter(survey => survey?.sent);
  const onboardingSatisfaction = satisfaction(surveys, survey => survey.rating);
  const countAttention = statuses[0].value + statuses[1].value;
  return `${page('Visão geral', `Carteira de clientes · Agenda simulada de ${shortDate(Schedule.today)}`, `<div class="page-tools">${interval()}${button('new-client', 'Adicionar cliente', '', 'button')}</div>`)}
    <div class="cockpit-kpis">
      <button type="button" class="cockpit-metric health-metric" data-action="view" data-value="clients">
        <span class="metric-label">Saúde geral dos clientes</span>${healthBadge({ score: average, label: average == null ? 'Sem base' : healthLevel(average) })}
        <small>${ratings.length} de ${clients.length} clientes com nota</small>
      </button>
      ${cockpitMetric('Saúde em atenção', n(countAttention), `${statuses[0].value} em estado crítico`, 'pulse', 'red', 'view', 'clients')}
      ${cockpitMetric('Tarefas para hoje', n(work.today.length), `${work.overdue.length} vencidas na carteira`, 'calendar', 'blue', 'task-bucket', 'today')}
      ${cockpitMetric('WhatsApp sem resposta', n(new Set(messages.map(item => item.clientId)).size), `${messages.length} retornos pendentes`, 'chat', 'green', 'view', 'whatsapp')}
    </div>
    <div class="cockpit-grid">
      <section class="panel rank-panel">${panelHead('Clientes que precisam de atenção', '', button('view', 'Ver carteira', 'clients', 'quiet'))}${rankList(ranked.filter(client => accountHealth(client).score != null).slice(0, 4))}${ratings.length < clients.length ? `<div class="list-note">${clients.length - ratings.length} oficinas sem nota</div>` : ''}</section>
      <section class="panel today-panel">${panelHead('Tarefas de hoje', `${work.today.length} tarefas com prazo em ${shortDate(Schedule.today)}`, button('task-bucket', 'Ver tarefas', 'today', 'quiet'))}${compactTaskList(work.today.slice(0, 5))}${work.overdue.length ? `<div class="list-note urgent-text">${button('task-bucket', `${work.overdue.length} tarefas vencidas`, 'overdue', 'text-action')}</div>` : ''}</section>
    </div>
    <div class="cockpit-grid lower-grid">
      <section class="panel">${panelHead('Onboardings em andamento', `${activeOnboarding.length} oficinas em implantação`)}
        <ul class="onboarding-preview">${activeOnboarding.map(client => {
          const plan = Schedule.summary(scheduleRecords[client.id]);
          const priority = plan.overdue[0] || plan.corrections[0];
          return `<li><div>${profileButton(client, 'cronograma', client.name, 'text-action')} <small>${escapeHtml(plan.stage)}</small></div><span class="onboarding-meter"><progress aria-label="Progresso do onboarding" value="${plan.done}" max="${plan.total || 1}"></progress><span>${plan.done}/${plan.total}</span></span><div><small>${plan.next ? `Próxima · ${escapeHtml(plan.next.title)} · ${shortDate(plan.next.due)}` : 'Sem tarefa futura programada'}</small>${priority ? `<small class="urgent-text">${plan.overdue.length ? 'Vencida' : 'Em correção'} · ${escapeHtml(priority.title)}</small>` : ''}</div><span>${delayBadges(flaggedTasks(plan))}</span></li>`;
        }).join('')}</ul>${activeOnboarding.length ? '' : '<p class="empty">Nenhuma oficina está em implantação.</p>'}</section>
      <section class="panel score-distribution">${panelHead('Distribuição da saúde', `${clients.length} clientes nesta semana`)}${comparisonBars(statuses)}<div class="list-note"><strong>CSAT das avaliações da semana · ${percentage(result.rate)}</strong><small>${result.good} notas 4 ou 5 em ${result.total} respostas</small></div><div class="list-note"><strong>CSAT de onboarding · ${percentage(onboardingSatisfaction.rate)}</strong><small>${onboardingSatisfaction.good} notas 4 ou 5 · ${onboardingSatisfaction.total} respostas · ${surveys.length} formulários enviados</small></div></section>
    </div>
    ${activityOverview(clients)}`;
}

function activityOverview(clients) {
  const rows = [
    ['Conversas recebidas', client => client.row?.channels.reduce((sum, count) => sum + count, 0)],
    ['Orçamentos enviados', client => client.row?.quotes],
    ['Agendamentos criados', client => client.row?.booked],
    ['Ligações recebidas', client => client.row?.calls?.[0]],
    ['Ligações atendidas', client => client.row?.calls?.[1]],
  ];
  return `<section class="panel section-gap">${panelHead('Atendimento das oficinas', 'Totais das oficinas com dados disponíveis na semana selecionada.')}
    <dl class="activity-summary">${rows.map(([label, select]) => {
      const values = clients.map(select).filter(value => value != null);
      return `<div><dt>${label}</dt><dd>${values.length ? n(values.reduce((a, b) => a + b, 0)) : 'n/d'}</dd><small>${values.length} de ${clients.length} oficinas</small></div>`;
    }).join('')}</dl>
    <details class="activity-by-client"><summary>Ver dados por oficina</summary><div class="table-wrap" role="region" tabindex="0" aria-label="Atendimento por oficina"><table>
    <thead><tr><th scope="col">Oficina</th>${rows.map(([label]) => `<th scope="col">${label}</th>`).join('')}</tr></thead><tbody>
    ${clients.map(client => `<tr><th scope="row">${profileButton(client, 'conversas', client.name, 'text-action')}</th>${rows.map(([, select]) => `<td>${n(select(client))}</td>`).join('')}</tr>`).join('')}
    </tbody></table></div></details></section>`;
}

const whatsappSeed = [
  { id: 'w1', clientId: 'c3', date: '2026-11-27', direction: 'Oficina', topic: 'Confirmação da próxima reunião' },
  { id: 'w2', clientId: 'c2', date: '2026-11-30', direction: 'Oficina', topic: 'Envio dos preços para ajuste das campanhas' },
  { id: 'w3', clientId: 'c6', date: '2026-12-01', direction: 'Oficina', topic: 'Validação de acesso e horário de treinamento' },
  { id: 'w4', clientId: 'c8', date: '2026-12-01', direction: 'Engrena', topic: 'Posição sobre a configuração da caixa de entrada' },
];
function whatsappItems() { return whatsappSeed.filter(item => !whatsappReplies[item.id]); }

function whatsappView() {
  const list = whatsappItems().filter(item => !whatsappFilter || item.direction === whatsappFilter);
  return `${page('WhatsApp sem resposta', 'Retornos entre a Engrena e as oficinas.', '')}<section class="panel">
    ${panelHead('Retornos pendentes', `${list.length} pendências`)}<div class="filter-row"><label class="field">Aguardando<select data-cockpit-filter="whatsapp">${choices([['', 'Todos'], 'Oficina', 'Engrena'], whatsappFilter)}</select></label></div>
    ${list.length ? `<ul class="work-list">${list.map(item => `<li><div><strong>${escapeHtml(item.topic)}</strong><small>${profileButton(catalog[item.clientId], 'cronograma', catalog[item.clientId].name, 'text-action')} · Desde ${shortDate(item.date)}</small></div><span class="mini-tag ${item.direction === 'Engrena' ? 'engrena' : 'office'}">Aguardando ${item.direction}</span>${button('whatsapp-done', 'Marcar respondido', item.id)}</li>`).join('')}</ul>` : '<p class="empty">Todos os retornos deste filtro estão em dia.</p>'}</section>`;
}

const connectionSeed = {
  c1: { ending: '0101', connected: true },
  c2: { ending: '0102', connected: true },
  c3: { ending: '0103', connected: false },
  c4: { ending: '0104', connected: true },
  c5: { ending: '0105', connected: true },
  c6: { ending: '0106', connected: true },
  c8: { ending: '0108', connected: false },
};

function whatsappConnection(id) {
  return connectionSeed[id] ?? { ending: null, connected: false };
}

function connectionTag(connected, inProfile = false) {
  const status = connected ? 'Conectado' : 'Desconectado';
  return `<span class="tag connection-tag ${connected ? 'green' : 'red'}${inProfile ? ' connection-profile' : ''}">
    <i aria-hidden="true"></i>${inProfile ? `WhatsApp ${status.toLocaleLowerCase('pt-BR')}` : status}
  </span>`;
}

function connectionsView() {
  const entries = Object.values(catalog).map(client => ({ client, ...whatsappConnection(client.id) }));
  const disconnected = entries.filter(item => !item.connected).length;
  const visible = entries.filter(item => !connectionFilter || String(item.connected) === connectionFilter)
    .sort((a, b) => Number(a.connected) - Number(b.connected) || a.client.name.localeCompare(b.client.name, 'pt-BR'));
  return `${page('Conexões', 'Status do WhatsApp de cada oficina no ChatEngrena.', '')}
    <section class="panel">
      ${panelHead('WhatsApp das oficinas', `${entries.length - disconnected} conectadas · ${disconnected} desconectadas`)}
      <div class="filter-row"><label class="field">Status<select data-cockpit-filter="connections">
        ${choices([['', 'Todos'], ['false', 'Desconectados'], ['true', 'Conectados']], connectionFilter)}
      </select></label></div>
      ${visible.length ? `<div class="table-wrap" role="region" tabindex="0" aria-label="Conexões das oficinas">
        <table class="connection-table"><thead><tr><th scope="col">Oficina</th><th scope="col">Número do WhatsApp</th><th scope="col">Status</th></tr></thead>
        <tbody>${visible.map(({ client, ending, connected }) => `<tr>
          <th scope="row">${profileButton(client, 'nota', client.name, 'client-link')}</th>
          <td>${ending ? `Final ${escapeHtml(ending)}` : 'Sem número cadastrado'}</td>
          <td>${connectionTag(connected)}</td>
        </tr>`).join('')}</tbody></table></div>` : '<p class="empty">Nenhuma oficina com este status.</p>'}
    </section>`;
}

const bucketLabels = { overdue: 'Vencidas', today: 'Hoje', week: 'Nesta semana' };
function tasksView() {
  const buckets = dashboardTasks();
  const list = buckets[taskBucket];
  return `${page('Tarefas', `Agenda da carteira · ${shortDate(Schedule.today)}`, '')}
    <div class="task-counts">${Object.entries(bucketLabels).map(([key, label]) => `<button class="bucket-button ${key === 'overdue' ? 'overdue' : ''}" type="button" aria-pressed="${taskBucket === key}" data-action="task-bucket" data-value="${key}">${escapeHtml(label)} <strong>${buckets[key].length}</strong></button>`).join('')}</div>
    <section class="panel">${panelHead(`Tarefas · ${bucketLabels[taskBucket]}`, taskBucket === 'week' ? 'Próximos dias desta semana.' : '')}
      ${list.length ? `<ul class="work-list">${list.map(task => taskRow(task, catalog[task.clientId])).join('')}</ul>` : '<p class="empty">Nenhuma tarefa neste recorte.</p>'}</section>`;
}

function taskRow(task, client, inProfile = false) {
  const status = task.notApplicable ? 'Não se aplica' : task.doneAt ? (task.doneAt > task.due ? 'Concluída com atraso' : 'Concluída') : task.status === 'correction' ? 'Em correção' : task.due < Schedule.today ? 'Vencida' : task.due === Schedule.today ? 'Hoje' : 'Programada';
  const owner = responsible(task);
  const tone = status === 'Vencida' || status === 'Em correção' ? 'red' : status === 'Concluída' ? 'green' : '';
  return `<li><div class="task-copy"><strong>${escapeHtml(task.title)}</strong><small>${inProfile ? escapeHtml(task.detail || '') : `${profileButton(client, 'cronograma', client.name, 'text-action')} · ${escapeHtml(task.group)}`}</small>${task.note ? `<small>${escapeHtml(task.note)}</small>` : ''}</div>
    <span class="mini-tag ${owner === 'Engrena' ? 'engrena' : owner === 'Oficina' ? 'office' : 'neutral'}">${escapeHtml(owner === 'Pendente' ? 'A verificar' : owner)}</span>
    <span class="task-status ${tone}"><time datetime="${escapeHtml(task.due)}">${shortDate(task.due)}</time><small>${status}</small></span>
    ${button('task-edit', 'Abrir tarefa', `${client.id}/${task.id}`)}</li>`;
}

const scheduleSections = { onboarding: 'Onboarding', post: 'Rotina mensal' };

function scheduleView(client) {
  const record = scheduleRecords[client.id];
  const plan = Schedule.summary(record);
  const phase = scheduleSection || plan.phase;
  const tabs = `<nav class="schedule-switch" aria-label="Fases do cronograma">${Object.entries(scheduleSections).map(([key, label]) =>
    `<button type="button" data-action="schedule-section" data-value="${key}" aria-pressed="${phase === key}">${label}</button>`).join('')}</nav>`;
  if (phase === 'post' && !record.completedAt) {
    return `${tabs}<section class="panel panel-pad"><h2>Rotina pós-onboarding</h2><p>As tarefas mensais ficam disponíveis após concluir o onboarding.</p></section>`;
  }
  const groups = new Map();
  for (const task of Schedule.tasks(record).filter(task => task.phase === phase)) {
    if (!groups.has(task.group)) groups.set(task.group, []);
    groups.get(task.group).push(task);
  }
  const archived = phase === 'onboarding' && Boolean(record.completedAt);
  const phaseTitle = phase === 'onboarding' ? 'Ficha de onboarding' : 'Rotina pós-onboarding';
  const finished = plan.done === plan.total;
  const overdue = plan.overdue[0];
  const controls = phase === 'onboarding'
    ? `<button class="button" type="button" data-action="onboarding-close" data-value="${escapeHtml(client.id)}"${finished ? '' : ' disabled'}>Concluir onboarding</button>`
    : finished ? button('cycle-start', 'Iniciar próximo ciclo', client.id, 'button') : '';
  return `${tabs}<div class="schedule-intro panel panel-pad"><div><h2>${phaseTitle}</h2>
    ${archived ? `<p>Concluído em ${date(record.completedAt)}</p>` : `<p>${escapeHtml(plan.stage)} · ${plan.done} de ${plan.total} tarefas</p>
    ${phase === 'post' ? `<p>Ciclo de ${shortDate(record.cycleStart)}</p>` : ''}${controls}`}</div>
    ${archived ? '' : `<div class="schedule-summary">${plan.next ? `<p><strong>Próxima</strong> ${escapeHtml(plan.next.title)} · ${shortDate(plan.next.due)}</p>` : ''}
    ${overdue ? `<p class="urgent-text"><strong>Vencida</strong> ${escapeHtml(overdue.title)} · ${escapeHtml(responsible(overdue) === 'Pendente' ? 'A verificar' : responsible(overdue))}</p>` : ''}
    ${plan.corrections.length ? `<p class="urgent-text">${plan.corrections.length} em correção</p>` : ''}</div>`}</div>
    ${phase === 'onboarding' ? onboardingInfo(client, record) : ''}
    <div class="schedule-groups">${[...groups].map(([group, items]) => {
      const total = items.filter(item => item.doneAt || item.notApplicable).length;
      const opened = !archived && (group === plan.stage || items.some(item => item.id === plan.next?.id || item.id === overdue?.id));
      return `<details class="panel schedule-group"${opened ? ' open' : ''}><summary><strong>${escapeHtml(group)}</strong><span>${total} de ${items.length}</span></summary><ul class="work-list">${items.map(task => taskRow(task, client, true)).join('')}</ul></details>`;
    }).join('')}</div>${phase === 'post' && record.pastCycles?.length ? `<details class="panel section-gap schedule-group"><summary><strong>Ciclos anteriores</strong></summary><div class="inside">${record.pastCycles.map(cycle => `<p>Ciclo de ${date(cycle.start)} · ${cycle.tasks.length} tarefas tratadas</p>`).join('')}</div></details>` : ''}
    ${phase === 'post' ? `<div class="schedule-goals">${profileButton(client, 'metas', 'Ver metas da oficina', 'quiet')}</div>` : archived ? surveyPanel(client, record.survey) : ''}`;
}

const onboardingFields = { contact: 'Responsável da oficina', scope: 'Serviços e canais combinados', objective: 'Meta de implantação', notes: 'Pendências e observações' };
function onboardingInfo(client, record) {
  const info = record.info ?? {};
  return `<section class="panel onboarding-data">${panelHead('Dados da ficha de onboarding', `Implantação iniciada em ${date(record.start)}`, button('onboarding-edit', 'Editar ficha', client.id))}
    <dl class="activity-summary onboarding-fields">${Object.entries(onboardingFields).map(([key, label]) => `<div><dt>${label}</dt><dd>${escapeHtml(info[key] || (key === 'contact' ? client.owner : 'A preencher'))}</dd></div>`).join('')}</dl></section>`;
}

function surveyPanel(client, survey) {
  const sent = survey?.sent ? date(survey.sent) : 'Envio a registrar';
  const rating = survey?.rating != null ? `${survey.rating} de 5` : 'Sem resposta';
  return `<section class="panel section-gap">${panelHead('Pesquisa pós-onboarding', 'Registre o envio e a nota informada na primeira pergunta do formulário.', button('survey-edit', 'Registrar pesquisa', client.id))}
    <div class="inside">${statList([['Envio', sent], ['Nota individual de CSAT', rating], ['Motivo', escapeHtml(survey?.reason || 'Sem motivo registrado')]])}</div></section>`;
}

const defaultGoals = { firstReply: 25, followUp: 10, serviceValue: 8 };
const goalTypes = {
  ...Object.fromEntries(CS.metrics.map(item => [item.key, { label: item.name, unit: 'count', measure: item.key }])),
  firstReply: { label: 'Atendimentos humanos no prazo', unit: 'count', measure: 'firstReply' },
  quoteSent: { label: 'Orçamentos enviados no prazo', unit: 'count', measure: 'quoteSent' },
  responseTime: { label: 'Tempo médio de resposta', unit: 'min', select: row => row.speedAvg },
  quotes: { label: 'Orçamentos enviados', unit: 'count', select: row => row.quotes },
  closedBookings: { label: 'Agendamentos fechados', unit: 'count' },
  bookings: { label: 'Agendamentos criados', unit: 'count', select: row => row.booked },
  contacts: { label: 'Contatos recebidos', unit: 'count', select: row => row.channels.reduce((sum, amount) => sum + amount, 0) },
  answeredCalls: { label: 'Ligações atendidas', unit: 'count', select: row => row.calls?.[1] },
};
const goalNumber = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

function goalEntries(client) {
  const saved = goals[client.id];
  if (Array.isArray(saved)) return saved.map(goal => {
    if (!goalTypes[goal.type]?.measure || goal.unit === 'count') return goal;
    return { ...goal, unit: 'count', target: null, actual: null,
      previousRate: { target: goal.target, actual: goal.actual } };
  });
  const examples = !saved && CS.seed[client.id] && client.plan !== 'Assessoria';
  const targets = saved ?? (examples ? defaultGoals : {});
  const [start, end] = examples ? CS.weeks[CS.latest] : ['', ''];
  return Object.entries(targets).filter(([type, target]) => Object.hasOwn(goalTypes, type) && Number.isFinite(target))
    .map(([type, target]) => ({ id: `legacy-${type}`, type, unit: 'count', target: examples ? target : null,
      start, end, actual: null, ...(!examples && { previousRate: { target, actual: null } }) }));
}

function goalValue(value, type) {
  return `${goalNumber.format(value)}${type.unit === 'min' ? ' min' : ''}`;
}

function goalResult(client, goal, type) {
  if (goal.actual != null) return { value: goal.actual, source: 'Registro manual' };
  if (!goal.start || !goal.end || (!type.select && !type.measure)) return null;
  const matching = CS.weeks.flatMap(([start, end], i) => start >= goal.start && end <= goal.end ? [i] : []);
  if (!matching.length || CS.weeks[matching[0]][0] !== goal.start || CS.weeks[matching.at(-1)][1] !== goal.end) return null;
  const rows = matching.map(i => CS.baseline(client, i, edits));
  if (rows.some(row => !row)) return null;
  if (type.unit === 'min' && rows.length !== 1) return null;
  const values = rows.map(row => {
    if (!type.measure) return type.select(row);
    const item = row.measures[type.measure];
    return item?.state === 'count' ? item.done : null;
  });
  if (values.some(item => item == null)) return null;
  const value = values.reduce((sum, item) => sum + item, 0);
  return { value, source: 'Indicadores do período' };
}

function goalsPanel(client) {
  const entries = goalEntries(client);
  return `<section class="panel">${panelHead('Metas da oficina', '', button('goal-edit', 'Adicionar meta', '', 'button'))}
    ${entries.length ? `<div class="goal-list">${entries.map(goal => {
      const type = goalTypes[goal.type];
      const maximum = type.unit === 'min';
      const hasTarget = goal.target != null;
      const result = goalResult(client, goal, type);
      const actual = result?.value;
      const reached = hasTarget && actual != null && (maximum ? actual <= goal.target : actual >= goal.target);
      const progress = !hasTarget || actual == null ? null : reached ? 100 :
        (maximum ? goal.target / actual : actual / goal.target) * 100;
      const comparison = progress == null ? '' : `${goalValue(actual, type)} ${maximum ? 'de um limite de' : 'de'} ${goalValue(goal.target, type)}`;
      const status = !goal.start || !goal.end ? 'Definir datas' : Schedule.today < goal.start ? 'Planejada' :
        Schedule.today > goal.end ? 'Encerrada' : 'Em andamento';
      return `<article class="goal-card">
        <header><h3>${escapeHtml(type.label)}</h3>${tag(status)}</header>
        <div class="goal-progress">
          <p class="goal-target">${!hasTarget ? (actual == null ? 'Objetivo a definir' : `Realizado <strong>${goalValue(actual, type)}</strong>`) : actual == null
            ? `${maximum ? 'Limite' : 'Objetivo'} <strong>${goalValue(goal.target, type)}</strong>`
            : `<strong>${goalValue(actual, type)}</strong> ${maximum ? 'de um limite de' : 'de'} <strong>${goalValue(goal.target, type)}</strong>`}</p>
          ${progress == null ? `<div class="goal-track" aria-hidden="true"></div>${hasTarget ? '<small>Sem resultado registrado</small>' : ''}` :
            `<progress aria-label="Progresso da meta de ${escapeHtml(type.label)}" aria-valuetext="${escapeHtml(comparison)}" value="${progress}" max="100"></progress>
            <small>${reached ? 'Meta atingida · ' : ''}${result.source}</small>`}
        </div>
        <dl class="goal-dates"><div><dt>Início</dt><dd>${date(goal.start) || 'A definir'}</dd></div><div><dt>Fim</dt><dd>${date(goal.end) || 'A definir'}</dd></div></dl>
        ${button('goal-edit', hasTarget ? 'Editar meta' : 'Definir objetivo', goal.id, 'quiet goal-edit')}
      </article>`;
    }).join('')}</div>` : '<p class="empty">Adicione a primeira meta para esta oficina.</p>'}</section>`;
}

const adChannels = [['', 'Todos os canais'], ['Google', 'Google Ads'], ['Meta', 'Meta Ads']];
function matchingCampaigns(clientId) {
  return Ads.campaigns(clientId, index).filter(campaign => !adsChannel || campaign.channel === adsChannel);
}
function adTotalsCards(totals) {
  return `<div class="cockpit-kpis">${cockpitMetric('Conversões', totals ? n(totals.conversions) : 'n/d', 'Conversões atribuídas aos anúncios', 'conversion')}${cockpitMetric('Taxa de conversão', percentage(totals?.conversionRate), 'Conversões por clique', 'pulse')}${cockpitMetric('CTR', percentage(totals?.ctr), 'Cliques por impressão', 'bars')}${cockpitMetric('Custo por conversão', cost(totals?.cpaCents), 'Investimento por conversão', 'wallet')}</div>`;
}
function adColumns(totals) {
  return `<td><strong>${totals ? n(totals.conversions) : 'n/d'}</strong></td><td>${percentage(totals?.conversionRate)}</td><td>${percentage(totals?.ctr)}</td><td>${cost(totals?.cpaCents)}</td><td>${cost(totals?.spendCents)}</td>`;
}
function adTable(name, rows) {
  return `<div class="table-wrap" role="region" tabindex="0" aria-label="Tabela de resultados de anúncios"><table><thead><tr><th scope="col">${name}</th><th scope="col">Conversões</th><th scope="col">Taxa de conversão</th><th scope="col">CTR</th><th scope="col">Custo por conversão</th><th scope="col">Investimento</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}
function adsView() {
  const clients = portfolio();
  const byClient = clients.map(client => ({ client, campaigns: matchingCampaigns(client.id) }));
  const total = Ads.aggregate(byClient.flatMap(entry => entry.campaigns));
  return `${page('Anúncios', 'Resultados por conta e semana de indicadores.')}${adTotalsCards(total)}<section class="panel section-gap">
    ${panelHead('Resultados por cliente', 'Abra uma conta para consultar campanhas.')}
    <div class="filter-row"><label class="field">Canal<select data-cockpit-filter="ads-channel">${choices(adChannels, adsChannel)}</select></label></div>
    ${adTable('Cliente', byClient.map(({ client, campaigns }) => `<tr><td>${profileButton(client, 'ads', client.name, 'client-link')}<small>${campaigns.length ? `${campaigns.length} campanhas` : 'Sem dados no período'}</small></td>${adColumns(Ads.aggregate(campaigns))}</tr>`).join(''))}</section>`;
}
function clientAdsView(client) {
  const campaigns = matchingCampaigns(client.id);
  const selected = campaigns.find(item => item.id === campaignId);
  const show = selected ? [selected] : campaigns;
  return `${adTotalsCards(Ads.aggregate(show))}<section class="panel section-gap">${panelHead('Resultados por campanha', selected ? escapeHtml(selected.name) : 'Campanhas da conta no período selecionado.')}
    <div class="filter-row"><label class="field">Canal<select data-cockpit-filter="ads-channel">${choices(adChannels, adsChannel)}</select></label><label class="field campaign-filter">Campanha<select data-cockpit-filter="campaign">${choices([['', 'Todas as campanhas'], ...campaigns.map(item => [item.id, item.name])], selected?.id || '')}</select></label></div>
    ${show.length ? adTable('Campanha', show.map(campaign => `<tr><td><strong>${escapeHtml(campaign.name)}</strong><small>${escapeHtml(campaign.channel)}</small></td>${adColumns(Ads.aggregate([campaign]))}</tr>`).join('')) : '<p class="empty">Nenhuma campanha com dados no período e canal selecionados.</p>'}</section>`;
}
