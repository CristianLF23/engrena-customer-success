const workspace = document.querySelector('#workspace');
const main = document.querySelector('#main');
const dialog = document.querySelector('#dialog');
const dialogContent = document.querySelector('#dialog-content');
const storeKey = 'engrena-customer-success-demo-v3';
const number = new Intl.NumberFormat('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const whole = new Intl.NumberFormat('pt-BR');
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const longDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: 'UTC' });
const searchKey = value => String(value).normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const n = value => value == null ? 'Indisponível' : whole.format(value);
const decimal = value => value == null ? 'Sem base' : number.format(value);
const reais = value => value == null ? 'Indisponível' : money.format(value);
const date = value => value ? longDate.format(new Date(`${value}T12:00:00Z`)) : '';
const weekLabel = index => `${CS.weeks[index][2]} de 2026`;
const moods = { 'Saudável': 'green', 'Baixo': 'green', 'Resolvido': 'green', 'Normalizado': 'green', 'Atenção': 'amber', 'Média': 'amber', 'Em andamento': 'amber', 'Crítico': 'red', 'Alto': 'red', 'Alta': 'red', 'Crítica': 'red', 'Não se aplica': 'muted' };
const tag = label => `<span class="tag ${moods[label] || 'neutral'}"><i aria-hidden="true"></i>${escapeHtml(label)}</span>`;
const option = (value, text, selected) => `<option value="${escapeHtml(value)}"${String(value) === String(selected) ? ' selected' : ''}>${escapeHtml(text)}</option>`;
const choices = (values, selected) => values.map(item => Array.isArray(item) ? option(item[0], item[1], selected) : option(item, item, selected)).join('');
const button = (type, text, value = '', extra = 'button secondary') => `<button type="button" class="${extra}" data-action="${type}" data-value="${escapeHtml(value)}">${escapeHtml(text)}</button>`;
const catalog = Object.fromEntries(CS.clients.map(client => [client.id, client]));
const persistent = loadStorage();
let { edits, interventions, seen, newClients, goals, whatsappReplies } = persistent;
const operationReviews = persistent.operationReviews;
const scheduleRecords = { ...Schedule.seed(CS.clients), ...persistent.schedules };
for (const client of newClients) {
  catalog[client.id] = client;
  scheduleRecords[client.id] ??= Schedule.create(client);
}
let index = CS.latest;
let currentView = 'overview';
let clientId = '';
let detailSection = 'nota';
let scheduleSection = '';
const detailSections = { nota: 'Visão do cliente', cronograma: 'Cronograma', metas: 'Metas', ads: 'Anúncios', prioridades: 'Prioridades' };
let priorView = 'clients';
let noticeTimer;
let modalSource;
const defaultFilters = { search: '', label: '', plan: '', risk: '', sort: 'low', tenure: '', action: '', priority: '', alertArea: '', alertClient: '', alertType: '', alertState: 'Ativos' };
let filters = { ...defaultFilters };
let taskBucket = 'today';
let adsChannel = '';
let campaignId = '';
let whatsappFilter = '';
let connectionFilter = '';

function loadStorage() {
  const empty = { edits: {}, interventions: structuredClone(CS.firstActions), seen: {}, schedules: {}, newClients: [], goals: {}, whatsappReplies: {}, operationReviews: {} };
  try {
    const raw = JSON.parse(localStorage.getItem(storeKey));
    if (raw && Array.isArray(raw.interventions) && raw.edits && raw.seen) return { ...empty, ...raw };
    const previous = JSON.parse(localStorage.getItem('engrena-customer-success-demo-v2') ?? localStorage.getItem('engrena-customer-success-demo-v1'));
    if (Array.isArray(previous?.interventions)) empty.interventions = previous.interventions;
    return empty;
  } catch {
    return empty;
  }
}

function notify(message) {
  const notice = document.querySelector('#notice');
  notice.textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { notice.textContent = ''; }, 5200);
}

function save(message) {
  try {
    localStorage.setItem(storeKey, JSON.stringify({ edits, interventions, seen, newClients, schedules: scheduleRecords, goals, whatsappReplies, operationReviews }));
    notify(message);
  } catch {
    notify('Alteração aplicada nesta sessão. O navegador bloqueou o armazenamento local.');
  }
}

function portfolio() {
  const list = CS.portfolio(index, edits, seen);
  if (index !== CS.latest) return list;
  return [...list, ...newClients.map(client => ({ ...client, row: null, adoption: CS.score(client, null), alerts: [], risk: 'Em avaliação' }))];
}
function listAlerts() { return CS.alertList(index, edits, seen).sort((a, b) => CS.priorities[a.priority] - CS.priorities[b.priority]); }

function alertStatus(alert) {
  if (alert.cleared) return 'Normalizado';
  if (alert.unverified) return 'A verificar';
  const linked = interventions.filter(item => item.alert === alert.id);
  return linked.some(item => item.status !== 'Resolvido') ? 'Em andamento' : 'Em aberto';
}

function interval() {
  return `<label class="period no-print">Semana de indicadores<select data-period>${choices(CS.weeks.map((item, i) => [i, item[2]]).reverse(), index)}</select></label>`;
}

function page(title, description, actions = interval()) {
  return `<div class="pagehead"><div><h1>${title}</h1><p class="lead">${description}</p></div>${actions}</div>`;
}

function panelHead(title, description = '', actions = '') {
  return `<div class="panel-head"><div><h2>${title}</h2>${description ? `<p>${description}</p>` : ''}</div>${actions}</div>`;
}

function kpi(label, value, detail, kind = '') {
  return `<div class="kpi ${kind}"><p>${label}</p><strong>${value}</strong><small>${detail}</small></div>`;
}

function chart(id, values, kind = 'portfolio') {
  const compact = kind === 'client';
  const width = compact ? 365 : 674;
  const height = compact ? 124 : 181;
  const left = compact ? 36 : 42;
  const right = compact ? 339 : 610;
  const top = compact ? 14 : 19;
  const bottom = compact ? 94 : 149;
  const dateY = height - 7;
  const x = i => left + (right - left) * i / (CS.weeks.length - 1);
  const y = value => bottom - value / 100 * (bottom - top);
  const format = kind === 'client' ? n : decimal;
  const points = values.flatMap((value, i) => value === null ? [] : [{ value, i, x: x(i), y: y(value) }]);
  const contiguous = points.length > 1 && points[points.length - 1].i - points[0].i + 1 === points.length;
  let d = '';
  points.forEach((point, i) => {
    d += `${i > 0 && points[i - 1].i === point.i - 1 ? 'L' : 'M'} ${point.x} ${point.y} `;
  });
  const selected = points.find(point => point.i === index);
  const grid = (compact ? [100, 50, 0] : [100, 75, 50, 25, 0]).map(value => `<line class="grid" x1="${left}" x2="${right}" y1="${y(value)}" y2="${y(value)}"/><text x="${left - 8}" y="${y(value) + 4}" text-anchor="end">${value.toLocaleString('pt-BR')}</text>`).join('');
  const controls = points.map(point => {
    const active = point.i === index;
    return `<g class="chart-trigger ${active ? 'current' : ''}" role="button" tabindex="0" aria-pressed="${active}" aria-label="Semana ${CS.weeks[point.i][2]}, nota ${format(point.value)}" data-action="week" data-value="${point.i}">
      <title>${CS.weeks[point.i][2]} · ${format(point.value)}</title>
      <circle cx="${point.x}" cy="${point.y}" r="20" fill="transparent"/>
      <circle class="point-halo" cx="${point.x}" cy="${point.y}" r="11"/>
      <circle class="point" cx="${point.x}" cy="${point.y}" r="5.5"/>
    </g>`;
  }).join('');
  return `<div class="chart-wrap${compact ? ' chart-compact' : ''}">
    ${points.length ? `<svg viewBox="0 0 ${width} ${height}" class="chart" role="group" aria-labelledby="${id}">
      <title id="${id}">Histórico ${kind === 'portfolio' ? 'da média da carteira' : 'da nota da oficina'} por semana</title>
      <g aria-hidden="true">${grid}
      ${contiguous ? `<path class="chart-area" d="${d}L ${points.at(-1).x} ${bottom} L ${points[0].x} ${bottom} Z"/>` : ''}
      ${selected ? `<line class="selection" x1="${selected.x}" x2="${selected.x}" y1="${top}" y2="${bottom}"/>` : ''}
      <path class="chart-line" d="${d}"/>
      ${CS.weeks.map((w, i) => {
        const short = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', timeZone: 'UTC' })
          .format(new Date(`${w[0]}T12:00:00Z`)).replace(' de ', ' ').replace('.', '');
        const selectedClass = i === index ? ' selected-label' : '';
        return `${compact ? '' : `<text x="${x(i)}" y="${dateY}" text-anchor="middle" class="chart-long${selectedClass}">${w[2]}</text>`}
          <text x="${x(i)}" y="${dateY}" text-anchor="middle" class="chart-short${selectedClass}">${short}</text>`;
      }).join('')}</g>
      ${controls}</svg>` : '<p class="empty">A série ainda não tem notas calculáveis.</p>'}
    ${compact ? '' : `<div class="chart-foot"><span>${weekLabel(index)}</span>
      ${values[index] === null ? tag('Sem base') : healthBadge({ score: Math.round(values[index]), label: healthLevel(Math.round(values[index])) })}</div>`}
  </div>`;
}

function selectFilter(key, label, values) {
  return `<label class="field">${label}<select aria-label="${escapeHtml(label)}" data-filter="${key}">${choices(values, filters[key])}</select></label>`;
}

function filteredClients() {
  const risks = { Alto: 0, Atenção: 1, 'Em avaliação': 2, Baixo: 3 };
  return portfolio().filter(client => {
    const period = CS.weeks[index][1];
    const openAction = interventions.some(item => item.client === client.id && item.date <= period && (!item.closed || item.closed > period));
    const age = (Date.parse(period) - Date.parse(client.since)) / 86400000;
    return searchKey(client.name).includes(searchKey(filters.search)) &&
      (!filters.label || accountHealth(client).label === filters.label) &&
      (!filters.plan || client.plan === filters.plan) &&
      (!filters.risk || client.risk === filters.risk) &&
      (!filters.tenure || (filters.tenure === 'initial' ? age < 30 : age >= 30)) &&
      (!filters.action || (filters.action === 'alerts' ? client.alerts.length > 0 : openAction));
  }).sort((a, b) => {
    if (filters.sort === 'name') return a.name.localeCompare(b.name, 'pt-BR');
    if (filters.sort === 'low') return compareHealth(a, b);
    if (filters.sort === 'high') return (accountHealth(b).score ?? -Infinity) - (accountHealth(a).score ?? -Infinity);
    return risks[a.risk] - risks[b.risk] || b.alerts.length - a.alerts.length;
  });
}

function clientTable() {
  const list = filteredClients();
  const numericSort = ['low', 'high'].includes(filters.sort) ? (filters.sort === 'low' ? 'ascending' : 'descending') : 'none';
  const nameSort = filters.sort === 'name' ? 'ascending' : 'none';
  return list.length ? `<div class="table-wrap" role="region" tabindex="0" aria-label="Tabela da carteira com rolagem horizontal se necessário"><table aria-label="Oficinas monitoradas">
      <thead><tr><th scope="col" aria-sort="${nameSort}">Cliente</th><th scope="col" aria-sort="${numericSort}">Saúde da conta</th><th scope="col">Implantação e rotina</th><th scope="col">Atrasos e correções</th><th scope="col">Próxima tarefa</th></tr></thead><tbody>
      ${list.map(client => {
        const health = accountHealth(client);
        const schedule = health.schedule;
        return `<tr><td>${button('client', client.name, client.id, 'client-link')}<small>${escapeHtml(client.plan)} · ${escapeHtml(client.owner)}</small></td>
         <td>${healthBadge(health)}</td>
         <td><strong>${escapeHtml(schedule.stage)}</strong></td>
         <td>${delayBadges(health.flags)}</td><td>${schedule.next ? `<strong>${escapeHtml(schedule.next.title)}</strong><small>${date(schedule.next.due)}</small>` : '<span class="help">Sem tarefa programada</span>'}</td></tr>`;
      }).join('')}</tbody></table></div><div class="table-result" role="status">${list.length} oficinas com os filtros atuais</div>` :
    `<p class="empty" role="status">Nenhuma oficina corresponde aos filtros. ${button('clear', 'Limpar filtros', '', 'quiet')}</p>`;
}

function clientsView() {
  return `${page('Saúde da carteira', 'Acompanhe cada oficina e veja quais atrasos precisam de ação.', `<div class="page-tools">${interval()}${button('new-client', 'Adicionar cliente', '', 'button')}</div>`)}
  <section class="panel">${panelHead('Oficinas monitoradas')}
    <div class="filter-row">
      <label class="field search">Buscar oficina<input type="search" data-filter="search" value="${escapeHtml(filters.search)}" placeholder="Digite o nome da oficina"></label>
      ${selectFilter('label', 'Saúde', [['', 'Todas'], 'Saudável', 'Atenção', 'Crítico', 'Sem base', 'Não se aplica'])}
      ${selectFilter('plan', 'Serviço', [['', 'Todos'], 'Pacote completo', 'ChatEngrena', 'Assessoria'])}
      ${selectFilter('risk', 'Risco', [['', 'Todos'], 'Alto', 'Atenção', 'Em avaliação', 'Baixo'])}
      ${selectFilter('tenure', 'Tempo de carteira', [['', 'Qualquer'], ['initial', 'Menos de 30 dias'], ['mature', '30 dias ou mais']])}
      ${selectFilter('action', 'Acompanhamento', [['', 'Todos'], ['alerts', 'Com alertas'], ['pending', 'Com ações em aberto']])}
      ${selectFilter('sort', 'Ordenar por', [['risk', 'Risco e alertas'], ['name', 'Nome da oficina'], ['low', 'Menor nota'], ['high', 'Maior nota']])}
      ${button('clear', 'Limpar filtros', '', 'quiet')}
    </div><div id="client-table">${clientTable()}</div>
  </section>`;
}

function alertCard(alert, showOffice = true) {
  const status = alertStatus(alert);
  const linked = interventions.filter(item => item.alert === alert.id);
  const owner = linked.find(item => item.status !== 'Resolvido');
  return `<li class="alert-card" data-alert-id="${escapeHtml(alert.id)}" tabindex="-1">
    <div class="row">${tag(alert.priority)}${tag(status)}</div>
    <h3>${escapeHtml(alert.title)}</h3>
    <p><strong>${escapeHtml(catalog[alert.client].name)}</strong> · ${escapeHtml(alert.area)} · Semana até ${date(alert.date)} · ${escapeHtml(alert.metric)}</p>
    <p>${escapeHtml(alert.cleared ? 'A atualização da base da demonstração normalizou este sinal.' : alert.evidence)}</p>
    ${alert.unverified ? '<p>A base atual não permite confirmar a resolução. Confira a fonte antes de concluir.</p>' : ''}
    ${!alert.cleared ? `<p><strong>Ação sugerida</strong> ${escapeHtml(alert.action)}</p>` : ''}
    ${owner ? `<p><strong>${escapeHtml(owner.role)}</strong> · Prazo ${date(owner.due)}</p>` : ''}
    <footer>
       ${showOffice ? button('client', 'Abrir oficina', alert.client, 'quiet') : ''}
       ${index === CS.latest && !alert.cleared ? button(owner ? 'edit-intervention' : 'register-alert', owner ? 'Acompanhar ação' : 'Registrar ação', owner ? owner.id : alert.id) : ''}
    </footer></li>`;
}

function alertsView() {
  const available = listAlerts().filter(alert =>
    (!filters.priority || filters.priority === alert.priority) &&
    (!filters.alertArea || filters.alertArea === alert.area) &&
    (!filters.alertClient || filters.alertClient === alert.client) &&
    (!filters.alertType || filters.alertType === alert.key) &&
    (!filters.alertState || (filters.alertState === 'Ativos' ? !alert.cleared : alertStatus(alert) === filters.alertState)));
  return `${page('Prioridades da carteira', 'Veja os sinais de cada área e encaminhe a ação para a função responsável.')}
  <section class="panel">${panelHead('Alertas da semana')}
    <div class="filter-row">
    ${selectFilter('priority', 'Prioridade', [['', 'Todas'], 'Crítica', 'Alta', 'Média'])}
    ${selectFilter('alertArea', 'Área', [['', 'Todas'], ...CS.areas])}
    ${selectFilter('alertClient', 'Oficina', [['', 'Todas'], ...portfolio().map(c => [c.id, c.name])])}
    ${selectFilter('alertType', 'Tipo de alerta', [['', 'Todos'], ...Object.entries(CS.cause).map(([key, item]) => [key, item.title])])}
    ${selectFilter('alertState', 'Situação', [['Ativos', 'Ativos'], ['', 'Todos'], 'Em aberto', 'Em andamento', 'A verificar', 'Normalizado'])}
    </div>
    <div class="inside">${available.length ? `<ul class="alert-list">${available.map(alert => alertCard(alert)).join('')}</ul>` : '<p class="empty">Não há alertas para os filtros escolhidos.</p>'}</div>
  </section>`;
}

function interventionCard(item) {
  const status = item.closed && item.closed > CS.weeks[index][1] ? 'Em andamento' : item.status;
  const late = status !== 'Resolvido' && item.due < CS.weeks[index][1];
  return `<li class="intervention-card"><div class="row">${tag(status)}${late ? '<span class="tag red">Prazo vencido</span>' : ''}</div>
    <h3>${escapeHtml(item.text)}</h3><p>${escapeHtml(item.role)} · Registro ${date(item.date)} · Prazo ${date(item.due)}</p>
    ${item.diagnosis ? `<p><strong>Problema</strong> ${escapeHtml(item.diagnosis)}</p>` : ''}
    ${status === 'Resolvido' ? `<p><strong>Evidência de conclusão</strong> ${escapeHtml(item.evidence)}</p>` : ''}
    ${index === CS.latest ? `<footer>${button('edit-intervention', status === 'Resolvido' ? 'Ver registro' : 'Atualizar ação', item.id)}</footer>` : ''}
  </li>`;
}

function reviewRecords(id) {
  return operationReviews[id]?.[CS.weeks[index][0]] ?? {};
}

function scoreBreakdown({ id, adoption: score }) {
  const resolved = reviewRecords(id);
  const open = score.gaps.filter(item => !resolved[item.key]);
  const history = CS.metrics.filter(item => resolved[item.key]);
  const actions = items => `<ul class="health-actions">${items.map(item => `<li>
    <div><h3>${escapeHtml(item.name)}</h3>
    <p>${escapeHtml(item.action)}</p>
    <small>${n(item.done)} de ${n(item.total)} casos no prazo · Meta ${item.goal}%</small></div>
    <button class="button secondary review-action" type="button" data-action="review-resolve" data-value="${item.key}" aria-label="Resolver: ${escapeHtml(item.name)}">Resolver</button>
  </li>`).join('')}</ul>`;
  let message = '';
  if (score.label === 'Não se aplica') message = 'A nota operacional se aplica às oficinas que usam o ChatEngrena.';
  else if (score.value == null) {
    const areas = score.groups.filter(group => group.valid < group.applicable).map(group => group.name);
    message = `Confira se há dados suficientes para calcular a nota${areas.length ? ` em ${areas.join(', ')}` : ' no ChatEngrena'}.`;
  } else if (!open.length) message = history.length ? 'Nenhuma verificação pendente nesta semana.' : 'Os indicadores com dados suficientes atingiram as metas.';

  return `${message ? `<p class="help review-empty">${escapeHtml(message)}</p>` : actions(open.slice(0, 3))}
    ${open.length > 3 ? `<details class="more-health-actions" id="review-more"><summary>Ver outras verificações (${open.length - 3})</summary>${actions(open.slice(3))}</details>` : ''}
    ${history.length ? `<details class="more-health-actions" id="review-history"><summary>Resolvidas (${history.length})</summary>
      <ul class="health-actions">${history.map(item => `<li><div><h3>${escapeHtml(item.name)}</h3><small>Resolvida em ${date(resolved[item.key])}</small></div>
        <button class="button secondary review-action" type="button" data-action="review-reopen" data-value="${item.key}" aria-label="Reabrir: ${escapeHtml(item.name)}">Reabrir</button></li>`).join('')}</ul></details>` : ''}`;
}

function statList(rows) {
  return `<dl class="summary-metrics">${rows.map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
}

function measureText(row, key) {
  const entry = CS.groupCount(row, key);
  if (entry?.state !== 'count') return 'Indisponível';
  return entry.total === 0 ? 'Sem oportunidade' : `${n(entry.done)} de ${n(entry.total)}`;
}

function criterionText(row, key) {
  const entry = row?.measures[key];
  if (entry?.state !== 'count') return 'Indisponível';
  return entry.total ? `${n(entry.done)} de ${n(entry.total)}` : 'Sem casos elegíveis';
}

function operationDrawer(id, label, value, unit, content) {
  return `<details class="panel operation-drawer" id="${id}">
    <summary><span class="drawer-title">${label}</span>${value == null ? '' : `<span class="drawer-stat"><strong>${n(value)}</strong> ${unit}</span>`}</summary>
    <div class="inside">${content}</div></details>`;
}

function detailView() {
  const client = portfolio().find(item => item.id === clientId);
  if (!client) return `${page('Oficina sem dados no período', 'Selecione uma semana posterior à entrada da oficina.')}${button('view', 'Voltar à operação', 'clients')}`;
  const row = client.row;
  const score = client.adoption;
  const health = accountHealth(client);
  const records = interventions.filter(item => item.client === client.id && item.date <= CS.weeks[index][1]).sort((a, b) => b.date.localeCompare(a.date));
  const alerts = listAlerts().filter(item => item.client === client.id);
  const feedback = CS.weeks.slice(0, index + 1).map((week, i) => [week[2], CS.baseline(client, i, edits)?.scoreFeedback]).filter(([, rating]) => rating != null);
  const count = row?.channels.reduce((sum, amount) => sum + amount, 0);
  const conversationStats = row ? [
    ['Contatos recebidos', n(count)],
    ['Google', n(row.channels[0])], ['Meta', n(row.channels[1])], ['Outros e origem desconhecida', n(row.channels[2])],
    ['Ligações recebidas', n(row.calls?.[0])], ['Ligações atendidas', n(row.calls?.[1])],
    ['Ligações não atendidas', n(row.calls ? row.calls[0] - row.calls[1] : null)], ['Ligações feitas', n(row.calls?.[2])],
    ...(client.plan === 'Assessoria' ? [] : [
      ['Primeiras respostas humanas no prazo', criterionText(row, 'firstReply')],
      ['Tempo médio de resposta', row.speedAvg == null ? 'Indisponível' : `${n(row.speedAvg)} min`],
    ]),
  ] : [];
  const available = row && client.plan !== 'Assessoria';
  const noOperation = '<p class="help">Dados operacionais indisponíveis nesta semana.</p>';
  const operationDrawers = () => `<div class="operation-drawers section-gap">
    ${operationDrawer('oficina-conversas', 'Conversas', count, 'contatos recebidos', conversationStats.length ? statList(conversationStats) : noOperation)}
    ${operationDrawer('oficina-agenda', 'Agenda e pátio', available ? row.booked : null, 'agendamentos', available ?
      statList([['Agendamentos criados', n(row.booked)], ['Contatos da semana que agendaram', row.linkedBookings == null || count === 0 ? 'Indisponível' : `${row.linkedBookings} de ${count} (${Math.round(row.linkedBookings * 100 / count)}%)`], ['Presenças ou faltas registradas no prazo', criterionText(row, 'attendance')], ['Reagendamentos humanos confirmados no prazo', criterionText(row, 'reschedule')], ['Desfechos em atraso', n(row.patioLate)]]) : noOperation)}
    ${operationDrawer('oficina-resultados', 'Resultados', available ? row.quotes : null, 'orçamentos enviados', `
      ${available ? statList([['Orçamentos enviados', n(row.quotes)], ['Serviços lançados no prazo', criterionText(row, 'serviceRecord')], ['Lançamentos completos no prazo', criterionText(row, 'serviceValue')], ['Valor registrado pela oficina', reais(row.value)], ['Pós-vendas automáticos a verificar pela Engrena', n(row.aftercareLate)]]) : noOperation}
      <div class="drawer-feedback"><h3>Satisfação da oficina</h3><p>${escapeHtml(row?.feedbackNote || 'Sem comentário registrado na semana.')}</p>
      ${feedback.length ? statList(feedback.map(([period, rating]) => [period, `${rating} de 5`])) : '<p>Sem avaliação registrada até esta semana.</p>'}
      <details class="details-box"><summary>Responsáveis e próxima ação</summary><p>Engrena: função de Customer Success. Oficina: ${escapeHtml(client.owner)}.</p><p>${escapeHtml(client.alerts[0]?.action || client.next)}</p></details></div>`)}
    </div>`;
  const sections = {
    nota: () => `${pendingByOwner(client, health)}
      <section class="panel section-gap" aria-labelledby="review-title">
        <div class="panel-head"><h2 id="review-title" tabindex="-1">O que revisar na operação</h2></div>
        <div class="inside" id="operation-reviews">${scoreBreakdown(client)}</div>
      </section>${operationDrawers()}`,
    cronograma: () => scheduleView(client),
    metas: () => goalsPanel(client),
    ads: () => clientAdsView(client),
    prioridades: () => `<section class="panel panel-pad"><h2>Pendências por área</h2>
      <p>O painel reúne situações para revisar na fila de Prioridades e confirmar na conversa ou no card.</p>
      ${available ? statList([['Ações comerciais no prazo', measureText(row, 'priorities')], ['Atendimento · Aguardando equipe há mais de 60 min úteis', n(row.overdue)], ['Atendimento · Ações comerciais vencidas', n(row.openPriorities)], ['Pátio · Desfechos em atraso', n(row.patioLate)], ['Pós-venda · Envios automáticos a verificar', n(row.aftercareLate)]]) : noOperation}</section>
      <div class="pair section-gap priority-pair">
        <section class="panel">${panelHead('Sinais para Customer Success')}<div class="inside">
        ${alerts.length ? `<ul class="alert-list">${alerts.map(alert => alertCard(alert, false)).join('')}</ul>` : '<p class="empty">Nenhum alerta acionado nesta semana.</p>'}</div></section>
        <section class="panel">${panelHead('Intervenções registradas', '', index === CS.latest ? button('register', 'Nova intervenção', client.id, 'button') : '')}
        <div class="inside">${records.length ? `<ul class="intervention-list">${records.map(interventionCard).join('')}</ul>` : '<p class="empty">Nenhuma intervenção registrada até esta semana.</p>'}</div></section>
      </div>`,
  };
  const priorLabel = { overview: 'Visão geral', alerts: 'Prioridades', clients: 'Saúde da carteira', tasks: 'Tarefas', ads: 'Anúncios', whatsapp: 'WhatsApp', connections: 'Conexões', reports: 'Relatórios' }[priorView];
  return `
    <div class="row no-print">${button('view', `Voltar · ${priorLabel}`, priorView, 'quiet')}</div>
    <div class="pagehead">
      <div class="detail-top"><div><p class="eyebrow">${escapeHtml(client.plan)} · ${escapeHtml(health.schedule.stage)}</p><div class="client-title"><h1>${escapeHtml(client.name)}</h1>${connectionTag(whatsappConnection(client.id).connected, true)}</div>
      <p class="lead">${escapeHtml(client.owner)} · Cliente desde ${date(client.since)}</p></div></div>${interval()}
    </div>
    <div class="kpis">
      <div class="kpi health-metric"><p>Saúde da conta</p>${healthBadge(health)}
        ${button('health-history', 'Ver histórico', client.id, 'quiet history-trigger')}
      </div>
      ${kpi('Cobertura da base', score.coverage == null ? 'n/d' : `${Math.round(score.coverage)}%`, score.coverage != null && score.coverage < 70 ? 'Mínimo de 70% para gerar nota' : '')}
      ${kpi('Satisfação', row?.scoreFeedback == null ? 'n/d' : `${row.scoreFeedback} de 5`, '')}
      ${kpi('Risco de cancelamento', client.risk, `${client.alerts.length} alertas ativos na semana`, client.risk === 'Alto' ? 'risk' : '')}
    </div>
    <div class="detail-controls"><nav class="detail-tabs" aria-label="Áreas da oficina">
      ${Object.entries(detailSections).map(([key, label]) => `<button type="button" data-action="detail-section" data-value="${key}" aria-pressed="${detailSection === key}">${label}</button>`).join('')}</nav>
      ${row && index === CS.latest ? button('edit-data', 'Editar simulação', client.id) : ''}</div>
    ${sections[detailSection]()}`;
}

function reportData() {
  const list = portfolio();
  const curr = CS.aggregate(list);
  const previous = index ? Object.fromEntries(CS.portfolio(index - 1, edits).map(entry => [entry.id, entry])) : {};
  const back = index ? CS.aggregate(Object.values(previous)) : null;
  const currentSatisfaction = satisfaction(list);
  const pastSatisfaction = satisfaction(Object.values(previous));
  const scores = list.flatMap(client => {
    const now = client.adoption.value;
    const prior = previous[client.id]?.adoption.value;
    return now == null || prior == null ? [] : [{
      name: client.name, delta: Math.round((now - prior) * 10) / 10, now, prior,
      recovered: client.adoption.label === 'Saudável' && previous[client.id].adoption.label !== 'Saudável',
    }];
  });
  const activeAlerts = listAlerts().filter(alert => !alert.cleared);
  const grouped = new Map();
  for (const alert of activeAlerts) grouped.set(alert.title, (grouped.get(alert.title) ?? 0) + 1);
  const issues = [...grouped].sort((a, b) => b[1] - a[1]).map(([name, count]) => `${name} (${count})`);
  const vulnerable = list.filter(entry => entry.risk === 'Alto');
  const [start, end] = CS.weeks[index];
  const recorded = interventions.filter(item => item.date >= start && item.date <= end);
  const completed = interventions.filter(item => item.closed && item.closed >= start && item.closed <= end);
  const pending = interventions.filter(item => item.date <= end && (!item.closed || item.closed > end));
  const clearedAlerts = listAlerts().filter(item => item.cleared);
  const delta = curr.avg !== null && back?.avg != null ? Math.round((curr.avg - back.avg) * 10) / 10 : null;
  const variation = delta === null ? 'período sem comparação anterior' : delta === 0 ? 'estável frente à semana anterior' :
    `${delta > 0 ? 'alta' : 'queda'} de ${decimal(Math.abs(delta))} ponto${Math.abs(delta) === 1 ? '' : 's'} frente à semana anterior`;
  const summary = `A carteira tem ${curr.count} oficinas monitoradas${curr.rated ? ` e saúde operacional média de ${decimal(curr.avg)} de 100 entre ${curr.rated} com nota, ${variation}` : ' em uma semana sem base para nota média'}. ${curr.atRisk ? `${curr.atRisk} contrato${curr.atRisk === 1 ? '' : 's'} com risco alto, somando ${reais(curr.monthly)} de mensalidades expostas.` : 'Nenhum contrato com risco alto sinalizado na semana.'}`;
  const movement = entry => `${entry.name} passou de ${decimal(entry.prior)} para ${decimal(entry.now)}`;
  const context = [
    ['Distribuição da carteira', [`${curr.healthy} saudáveis, ${curr.attention} em atenção, ${curr.critical} críticos, ${curr.pending} sem base e ${curr.na} sem aplicação da nota.`]],
    ['Clientes que melhoraram', scores.filter(e => e.delta > 0).sort((a, b) => b.delta - a.delta).map(movement)],
    ['Clientes que pioraram', scores.filter(e => e.delta < 0).sort((a, b) => a.delta - b.delta).map(movement)],
    ['Clientes recuperados', scores.filter(e => e.recovered).map(movement)],
    ['Problemas mais frequentes', issues],
    ['Situação das intervenções', [`${recorded.length} ações registradas na semana, ${completed.length} concluídas e ${pending.length} em aberto ao fim da semana.`, `${activeAlerts.length} alertas ativos e ${clearedAlerts.length} normalizados.`]],
    ['Contratos com risco alto', vulnerable.map(client => `${client.name} · ${reais(client.monthly)} por mês`)],
    ['Evolução da satisfação', [currentSatisfaction.rate == null ? 'Sem avaliações na semana.' :
      `CSAT de ${percentage(currentSatisfaction.rate)}. ${currentSatisfaction.good} notas 4 ou 5 em ${currentSatisfaction.total} respostas.${pastSatisfaction.rate != null ? ` Na semana anterior, ${percentage(pastSatisfaction.rate)} em ${pastSatisfaction.total} respostas.` : ''}`]],
    ['Prioridades da próxima semana', activeAlerts.slice(0, 3).map(alert => `${catalog[alert.client].name} · ${alert.action}`)],
  ];
  return { summary, context, latest: curr, avg: CS.weeks.map((_, i) => CS.aggregate(CS.portfolio(i, edits)).avg) };
}

function reportsView() {
  const report = reportData();
  return `${page('Relatório semanal', 'Resumo da carteira para a gestão da Engrena.')}
  <section class="panel">
    ${panelHead('Resumo executivo', `${weekLabel(index)} · Dados fictícios`, `<div class="row no-print">${button('print', 'Imprimir', '', 'quiet')}${button('export', 'Baixar resumo', '', 'button')}</div>`)}
    <div class="inside"><p class="report-intro">${escapeHtml(report.summary)}</p></div>
    ${report.context.map(([heading, lines]) => `<div class="report-section"><h3>${escapeHtml(heading)}</h3>
      ${lines.length > 1 ? `<ul class="report-list">${lines.map(line => `<li>${escapeHtml(line)}</li>`).join('')}</ul>` :
      `<p>${escapeHtml(lines[0] || 'Sem ocorrências na semana.')}</p>`}</div>`).join('')}
  </section>
  <section class="panel section-gap">${panelHead('Histórico da saúde operacional média')}${chart('report-chart', report.avg)}</section>`;
}

function exportReport() {
  const { summary, context, avg } = reportData();
  const history = CS.weeks.slice(0, index + 1).map((_, i) => `${weekLabel(i)} · ${decimal(avg[i])}`).join('\n');
  const body = ['ENGRENA | CUSTOMER SUCCESS', `Resumo executivo · ${weekLabel(index)}`, 'Dados fictícios', '', summary,
    ...context.flatMap(([heading, lines]) => ['', heading, ...(lines.length ? lines : ['Sem ocorrências na semana.'])]),
    '', 'Histórico da saúde operacional média', history].join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', body], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `Engrena Resumo CS ${CS.weeks[index][1]}.txt`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const screens = { overview: cockpitOverview, clients: clientsView, alerts: alertsView, reports: reportsView, tasks: tasksView, ads: adsView, whatsapp: whatsappView, connections: connectionsView, detail: detailView };
function render() {
  const selected = currentView === 'detail' ? priorView : currentView;
  document.querySelectorAll('[data-view]').forEach(element => {
    if (element.dataset.view === selected) element.setAttribute('aria-current', 'page');
    else element.removeAttribute('aria-current');
  });
  const count = CS.aggregate(portfolio()).alerts;
  document.querySelector('#nav-count').textContent = count || '';
  document.querySelector('#whatsapp-count').textContent = whatsappItems().length || '';
  workspace.innerHTML = screens[currentView]();
}

function navigation(view, focus = true) {
  if (!screens[view]) return;
  currentView = view;
  render();
  if (focus) {
    main.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}

function setPeriod(period, target) {
  if (!CS.weeks[period]) return;
  const fromHistory = target === 'chart' && dialog.open && dialogContent.querySelector('.chart-compact');
  if (fromHistory) {
    modalSource = null;
    dialog.close();
  }
  index = period;
  if (!portfolio().some(item => item.id === filters.alertClient)) filters.alertClient = '';
  render();
  if (fromHistory) {
    workspace.querySelector('[data-action="health-history"]')?.focus({ preventScroll: true });
  } else if (target === 'chart') {
    workspace.querySelector(`[data-action="week"][data-value="${period}"]`)?.focus({ preventScroll: true });
  } else {
    workspace.querySelector('[data-period]')?.focus({ preventScroll: true });
  }
}

function modal(title, body, trigger) {
  modalSource = trigger;
  dialogContent.innerHTML = `<div class="modal-head"><h2 id="dialog-title">${escapeHtml(title)}</h2>${button('close', 'Fechar', '', 'quiet')}</div><div class="modal-body">${body}</div>`;
  dialog.showModal();
}

function healthHistory(id, trigger) {
  const client = catalog[id];
  if (!client || currentView !== 'detail' || clientId !== id) return;
  const values = CS.weeks.map((_, week) => CS.score(client, CS.baseline(client, week, edits)).value);
  modal('Histórico operacional', `<div class="client-history">
    ${values.some(value => value != null) ? '<p>Selecione uma semana no gráfico para abrir seus indicadores.</p>' : ''}
    ${chart('detail-chart', values, 'client')}
  </div>`, trigger);
}

function method(trigger) {
  modal('Metodologia de acompanhamento', `
    <p><strong>Pontuação de 0 a 100.</strong> Divida a taxa observada pela meta, limite a 100% e multiplique pelo peso. Some os pontos, divida pela soma dos pesos válidos e multiplique por 100. Arredonde para o inteiro mais próximo.</p>
    ${statList(CS.groups.map(group => [group.name, `${group.weight} pontos de peso`]))}
    <p><strong>Cobertura.</strong> A nota exige 70% do peso aplicável e critérios válidos em pelo menos dois blocos. Conversas e Prioridades comerciais precisam ter pelo menos metade do próprio peso aplicável com dados válidos. A base mínima é de cinco casos por critério. Zero oportunidades comprovadas retira o critério do peso aplicável.</p>
    <p><strong>Faixas.</strong> Saudável de 85 a 100. Atenção de 60 a 84. Crítico de 0 a 59. Assessoria sem ChatEngrena acompanha demanda, satisfação e risco.</p>
    <p><strong>Responsabilidade da oficina.</strong> A nota considera as ações que dependem da equipe. Kanban, pós-venda automático e falhas da IA são acompanhados fora da pontuação. Abra a Visão do cliente para ver o que revisar e o histórico da nota.</p>
    <p><strong>Tarefas e saúde da conta.</strong> Na semana mais recente, cada tarefa vencida ou em correção atribuída à Engrena ou à oficina desconta 3 pontos da nota operacional, até 18. Uma tarefa que se encaixa nos dois casos conta uma vez. Tarefas com causa a verificar permanecem visíveis. A data simulada da agenda é ${date(Schedule.today)}.</p>
    <p><strong>Anúncios.</strong> A taxa de conversão divide as conversões pelos cliques. CTR divide cliques por impressões. O custo por conversão divide investimento por conversões. Para contas e para a carteira, os indicadores usam as somas das campanhas.</p>
    <p><strong>Risco alto.</strong> Intenção de cancelar, falha crítica aberta ou avaliação de 3 ou menos. A receita em risco soma as mensalidades fictícias da Engrena desses contratos. A satisfação e os valores que a oficina registrou aparecem separadamente.</p>
    <p><strong>Demonstração local.</strong> Os indicadores editáveis são da semana mais recente. Cadastros, tarefas, metas e simulações ficam neste navegador quando o armazenamento local está disponível.</p>`, trigger);
}

function editData(id, trigger) {
  if (index !== CS.latest || !catalog[id]) return;
  const client = catalog[id];
  const row = CS.baseline(client, index, edits);
  if (!row) return;
  const fields = client.plan === 'Assessoria' ? '' : `
    <p class="help">Deixe os dois campos vazios para indicar que o dado está indisponível. Use 0 nos dois campos quando a fonte confirmar que não houve casos elegíveis.</p>
    ${CS.groups.map(group => `<fieldset class="edit-group"><legend>${escapeHtml(group.name)}</legend>${group.metrics.map(metric => {
      const entry = row.measures[metric.key];
      return `<div class="edit-row"><strong>${escapeHtml(metric.name)}</strong>
        <label class="field">Executados<input aria-label="${escapeHtml(metric.name)} executados" type="number" min="0" max="1000000" step="1" name="${metric.key}Done" value="${entry.state === 'missing' ? '' : entry.done}"></label>
        <label class="field">Elegíveis<input aria-label="${escapeHtml(metric.name)} elegíveis" type="number" min="0" max="1000000" step="1" name="${metric.key}Total" value="${entry.state === 'missing' ? '' : entry.total}"></label></div>`;
    }).join('')}</fieldset>`).join('')}
    <p class="help">Deixe um estoque de pendências vazio quando o dado estiver indisponível.</p>
    <label class="field">Contatos aguardando ação humana há mais de 60 minutos úteis<input type="number" name="overdue" min="0" max="1000000" value="${row.overdue ?? ''}"></label>
    <label class="field">Ações comerciais vencidas da semana ainda abertas<input type="number" name="openPriorities" min="0" max="1000000" value="${row.openPriorities ?? ''}"></label>
    <label class="field">Desfechos de pátio em atraso<input type="number" name="patioLate" min="0" max="1000000" value="${row.patioLate ?? ''}"></label>
    <label class="field">Envios de pós-venda em atraso<input type="number" name="aftercareLate" min="0" max="1000000" value="${row.aftercareLate ?? ''}"></label>`;
  modal('Editar dados da simulação', `<form id="scenario-form" data-client="${client.id}" class="edit-grid">
    ${fields}
    <label class="field">Satisfação da oficina<select name="feedback">${choices([['', 'Sem avaliação'], 1, 2, 3, 4, 5], row.scoreFeedback ?? '')}</select></label>
    ${client.plan === 'Assessoria' ? `<label class="field">Retorno do responsável registrado<select name="ownerSignal">${choices([['1', 'Sim'], ['0', 'Pendente']], row.ownerSignal ? '1' : '0')}</select></label>` : ''}
    <label class="field">Falha crítica em aberto<select name="failure">${choices([['0', 'Não'], ['1', 'Sim']], row.criticalFailure ? '1' : '0')}</select></label>
    <label class="field">Intenção explícita de cancelamento<select name="cancel">${choices([['0', 'Não'], ['1', 'Sim']], row.cancel ? '1' : '0')}</select></label>
    <p class="error" role="alert"></p>
    <div class="form-actions">${button('close', 'Cancelar')}<button type="submit" class="button">Recalcular indicadores</button></div>
    </form>`, trigger);
}

function storeScenario(form) {
  const id = form.dataset.client;
  const client = catalog[id];
  const values = new FormData(form);
  const row = structuredClone(CS.baseline(client, index, edits));
  const error = form.querySelector('.error');
  if (client.plan !== 'Assessoria') {
    for (const metric of CS.metrics) {
      const done = values.get(`${metric.key}Done`);
      const total = values.get(`${metric.key}Total`);
      if ((done === '') !== (total === '') || Number(done) > Number(total)) {
        error.textContent = `${metric.name}. Preencha os dois campos ou deixe ambos vazios. O número executado deve ser menor ou igual ao elegível.`;
        form.elements.namedItem(`${metric.key}Done`).focus();
        return;
      }
      row.measures[metric.key] = done === '' ? { state: 'missing', total: 0, done: 0 } : { state: 'count', total: Number(total), done: Number(done) };
    }
    for (const field of ['overdue', 'openPriorities', 'patioLate', 'aftercareLate']) {
      row[field] = values.get(field) === '' ? null : Number(values.get(field));
    }
    const { serviceRecord, serviceValue } = row.measures;
    if (serviceRecord.state === 'count' && serviceValue.state === 'count' &&
      (serviceValue.total !== serviceRecord.total || serviceValue.done > serviceRecord.done)) {
      error.textContent = 'Use a mesma base de serviços executados nos dois critérios. A quantidade de lançamentos completos deve ser menor ou igual à de serviços lançados no prazo.';
      form.elements.namedItem('serviceValueTotal').focus();
      return;
    }
    const work = CS.groupCount(row, 'priorities');
    if (work.state === 'count' && row.openPriorities != null && row.openPriorities > work.total - work.done) {
      error.textContent = 'As ações comerciais vencidas e abertas não podem exceder o total que ficou fora do prazo.';
      form.elements.namedItem('openPriorities').focus();
      return;
    }
  } else {
    row.ownerSignal = values.get('ownerSignal') === '1';
  }
  row.scoreFeedback = values.get('feedback') ? Number(values.get('feedback')) : null;
  row.criticalFailure = values.get('failure') === '1';
  row.cancel = values.get('cancel') === '1';
  row.lastNote = 'Indicadores ajustados na simulação';
  CS.alertList(index, edits, seen).filter(alert => !alert.cleared).forEach(alert => { seen[alert.id] = alert; });
  edits[id] = row;
  CS.alertList(index, edits, seen).filter(alert => !alert.cleared).forEach(alert => { seen[alert.id] = alert; });
  closeAndRender('edit-data', id);
  save('Indicadores recalculados na simulação.');
}

function intervention(id, alertId, item, trigger) {
  if (index !== CS.latest || !catalog[id]) return;
  const alert = alertId ? listAlerts().find(entry => entry.id === alertId) : null;
  const locked = item?.status === 'Resolvido';
  if (locked) {
    modal('Intervenção concluída', `<p>${escapeHtml(item.text)}</p><p><strong>Responsável</strong> ${escapeHtml(item.role)}</p>
      ${item.diagnosis ? `<p><strong>Problema</strong> ${escapeHtml(item.diagnosis)}</p><p><strong>Origem e evidência inicial</strong> ${escapeHtml(item.source || 'Pendente')}</p><p><strong>Causa</strong> ${escapeHtml(item.reason || 'Pendente')}</p>` : ''}
      <p><strong>Evidência de conclusão</strong> ${escapeHtml(item.evidence)}</p><p><strong>Encerramento</strong> ${date(item.closed)}</p>`, trigger);
    return;
  }
  modal(item ? 'Atualizar intervenção' : 'Nova intervenção', `<form id="intervention-form" class="edit-grid" data-id="${item?.id || ''}" data-client="${id}" data-alert="${escapeHtml(alertId || '')}">
    <p><strong>${escapeHtml(catalog[id].name)}</strong>${alert ? ` · ${escapeHtml(alert.title)}` : ''}</p>
    <label class="field">Problema observado<input name="diagnosis" maxlength="200" required value="${escapeHtml(item?.diagnosis ?? alert?.title ?? '')}"></label>
    <label class="field">Origem e evidência inicial<input name="source" maxlength="300" value="${escapeHtml(item?.source ?? alert?.evidence ?? '')}"></label>
    <label class="field">Causa confirmada<input name="reason" maxlength="200" placeholder="Deixe em branco se estiver investigando." value="${escapeHtml(item?.reason ?? '')}"></label>
    <label class="field">Ação<textarea name="text" required maxlength="500">${escapeHtml(item?.text ?? alert?.action ?? '')}</textarea></label>
    <label class="field">Responsável pela ação<select name="role" required>${choices(CS.roles, item?.role || alert?.owner || CS.roles[0])}</select></label>
    <label class="field">Prazo<input name="due" type="date" value="${item?.due || CS.asOf}" required></label>
    <label class="field">Status<select name="status">${choices(['Em aberto', 'Em andamento', 'Resolvido'], item?.status || 'Em aberto')}</select></label>
    <label class="field">Evidência de resolução<textarea name="evidence" maxlength="500" placeholder="Descreva o que confirmou a solução.">${escapeHtml(item?.evidence || '')}</textarea></label>
    ${alert ? '<p class="help">O registro documenta a ação. O alerta é normalizado quando o indicador da simulação deixa de disparar a regra.</p>' : ''}
    <p class="error" role="alert"></p><div class="form-actions">${button('close', 'Cancelar')}<button type="submit" class="button">Salvar intervenção</button></div>
    </form>`, trigger);
}

function storeIntervention(form) {
  const values = new FormData(form);
  const error = form.querySelector('.error');
  const text = values.get('text').trim();
  const diagnosis = values.get('diagnosis').trim();
  const status = values.get('status');
  const evidence = values.get('evidence').trim();
  if (!diagnosis || !text || (status === 'Resolvido' && !evidence)) {
    error.textContent = !diagnosis ? 'Descreva o problema observado.' : !text ? 'Descreva a ação a realizar.' : 'Registre a evidência para marcar a intervenção como resolvida.';
    form.elements.namedItem(!diagnosis ? 'diagnosis' : !text ? 'text' : 'evidence').focus();
    return;
  }
  const old = interventions.find(item => item.id === form.dataset.id);
  const id = old?.id ?? (globalThis.crypto?.randomUUID?.() || `i${Date.now()}`);
  const item = { id, client: form.dataset.client, alert: form.dataset.alert, date: old?.date || CS.asOf,
    due: values.get('due'), role: values.get('role'), status, text, diagnosis, source: values.get('source').trim(), reason: values.get('reason').trim(), evidence, closed: status === 'Resolvido' ? CS.asOf : '' };
  interventions = old ? interventions.map(entry => entry.id === id ? item : entry) : [...interventions, item];
  closeAndRender('edit-intervention', id);
  save('Intervenção registrada.');
}

function closeAndRender(action, value) {
  const source = modalSource;
  modalSource = null;
  dialog.close();
  render();
  const active = [...workspace.querySelectorAll(`[data-action="${action}"]`)].find(button => button.dataset.value === value);
  if (active) {
    const group = active.closest('details');
    if (group) group.open = true;
    active.focus({ preventScroll: true });
  }
  else if (source?.dataset.value && currentView === 'alerts') {
    const card = [...workspace.querySelectorAll('[data-alert-id]')].find(element => element.dataset.alertId === source.dataset.value);
    (card || main).focus({ preventScroll: true });
  } else {
    main.focus({ preventScroll: true });
  }
}

function newClientDialog(trigger) {
  modal('Adicionar cliente', `<form id="new-client-form" class="edit-grid">
    <p class="help">Use dados fictícios. O cadastro abre a ficha de onboarding e as tarefas do Dia 1.</p>
    <label class="field">Nome da oficina<input name="name" maxlength="70" required></label>
    <label class="field">Responsável na oficina<input name="owner" maxlength="80" required></label>
    <label class="field">Serviço contratado<select name="plan">${choices(['Pacote completo', 'ChatEngrena', 'Assessoria'], 'Pacote completo')}</select></label>
    <p class="error" role="alert"></p><div class="form-actions">${button('close', 'Cancelar')}<button type="submit" class="button">Criar cliente e onboarding</button></div>
  </form>`, trigger);
}

function storeNewClient(form) {
  const values = new FormData(form);
  const name = values.get('name').trim();
  const owner = values.get('owner').trim();
  if (!name || !owner || Object.values(catalog).some(item => searchKey(item.name) === searchKey(name))) {
    form.querySelector('.error').textContent = !name || !owner ? 'Preencha o nome e o responsável.' : 'Já existe um cliente com esse nome.';
    return;
  }
  const id = globalThis.crypto?.randomUUID?.() || `demo-${Date.now()}`;
  const client = { id, name, owner, plan: values.get('plan'), since: Schedule.today, monthly: 0, phase: 'Implantação', next: 'Validar informações iniciais' };
  catalog[id] = client;
  newClients = [...newClients, client];
  scheduleRecords[id] = Schedule.create(client);
  dialog.close();
  index = CS.latest;
  openProfile(id, 'cronograma');
  save('Cliente cadastrado com a ficha de onboarding.');
}

function taskDialog(value, trigger) {
  const [id, taskId] = value.split('/');
  const task = Schedule.tasks(scheduleRecords[id]).find(item => item.id === taskId);
  if (!task) return;
  const active = task.notApplicable ? 'not_applicable' : task.doneAt ? 'done' : task.status === 'correction' ? 'correction' : 'open';
  modal(task.title, `<form id="task-form" class="edit-grid" data-client="${escapeHtml(id)}" data-task="${escapeHtml(taskId)}">
    <p><strong>${escapeHtml(catalog[id].name)}</strong> · ${escapeHtml(task.group)}</p><p>${escapeHtml(task.detail)}</p>
    <label class="field">Status<select name="status">${choices([['open', 'Em aberto'], ['correction', 'Em correção'], ['done', 'Concluída'], ['not_applicable', 'Não se aplica']], active)}</select></label>
    <label class="field">Responsável por executar<select name="owner">${choices(['Engrena', 'Oficina'], task.owner)}</select></label>
    <label class="field">Atribuição do atraso ou falha<select name="blocker">${choices(['Engrena', 'Oficina', ['Pendente', 'A verificar']], responsible(task))}</select></label>
    <label class="field">Prazo<input type="date" name="due" value="${escapeHtml(task.due)}" required></label>
    <label class="field">Evidência, observação ou motivo<textarea name="note" maxlength="500">${escapeHtml(task.note ?? '')}</textarea></label>
    <p class="error" role="alert"></p><div class="form-actions">${button('close', 'Cancelar')}<button class="button" type="submit">Salvar tarefa</button></div>
  </form>`, trigger);
}

function storeTask(form) {
  const { client, task } = form.dataset;
  const values = new FormData(form);
  const status = values.get('status');
  const record = scheduleRecords[client];
  const prior = Schedule.tasks(record).find(item => item.id === task);
  if (!prior) return;
  if (record.completedAt && prior.phase === 'onboarding' && (status === 'open' || status === 'correction')) {
    form.querySelector('.error').textContent = 'A ficha de implantação já foi encerrada. Registre uma intervenção se houver nova pendência.';
    return;
  }
  scheduleRecords[client] = Schedule.updateTask(record, task, {
    status, owner: values.get('owner'), blocker: values.get('blocker'), due: values.get('due'), note: values.get('note').trim(),
    notApplicable: status === 'not_applicable', doneAt: status === 'done' ? prior.doneAt || Schedule.today : null,
  });
  closeAndRender('task-edit', `${client}/${task}`);
  save('Tarefa atualizada.');
}

function updateGoalFields(form) {
  const type = goalTypes[form.elements.type.value];
  const unit = type.count ? 'quantidade' : type.unit;
  form.querySelector('[data-goal-target]').textContent = `${type.maximum ? 'Limite da meta' : 'Valor da meta'} (${unit})`;
  form.querySelector('[data-goal-actual]').textContent = `Resultado registrado (${unit})`;
  for (const name of ['target', 'actual']) {
    const field = form.elements[name];
    field.step = type.count ? '1' : '0.1';
    if (type.unit === '%') field.max = '100';
    else field.removeAttribute('max');
  }
}

function goalDialog(id, trigger) {
  const client = catalog[clientId];
  if (!client || detailSection !== 'metas') return;
  const goal = goalEntries(client).find(item => item.id === id);
  if (id && !goal) return;
  const options = Object.entries(goalTypes).map(([key, item]) => [key, item.label]);
  modal(goal ? 'Editar meta' : 'Adicionar meta', `<form id="goal-form" class="edit-grid" data-id="${escapeHtml(id)}">
    <label class="field">Tipo de meta<select name="type" required>${choices(options, goal?.type || 'firstReply')}</select></label>
    <div class="goal-form-row">
      <label class="field">Início<input type="date" name="start" required value="${escapeHtml(goal?.start ?? Schedule.today)}"></label>
      <label class="field">Fim<input type="date" name="end" required value="${escapeHtml(goal?.end ?? '')}"></label>
    </div>
    <label class="field"><span data-goal-target>Valor da meta</span><input type="number" name="target" required min="0" value="${goal?.target ?? ''}"></label>
    <label class="field"><span data-goal-actual>Resultado registrado</span><input type="number" name="actual" min="0" value="${goal?.actual ?? ''}" aria-describedby="goal-actual-help"></label>
    <p class="help" id="goal-actual-help">Opcional. Deixe em branco para usar os indicadores do período, quando disponíveis.</p>
    <p class="error" role="alert"></p>
    <div class="form-actions">${button('close', 'Cancelar')}<button class="button" type="submit">Salvar meta</button></div>
    ${goal ? '<details class="goal-remove"><summary>Remover meta</summary><p class="help">Confirme para excluir esta meta e o progresso registrado.</p><button class="button secondary" type="submit" value="remove" formnovalidate>Confirmar remoção</button></details>' : ''}
  </form>`, trigger);
  updateGoalFields(dialogContent.querySelector('#goal-form'));
}

function storeGoal(form, remove) {
  const client = catalog[clientId];
  if (!client || detailSection !== 'metas') return;
  const entries = goalEntries(client);
  const id = form.dataset.id;
  const stored = entries.find(item => item.id === id);
  if (id && !stored) return;
  if (remove) {
    if (!stored) return;
    goals[clientId] = entries.filter(item => item.id !== id);
    closeAndRender('goal-edit', '');
    save('Meta removida.');
    return;
  }
  const values = new FormData(form);
  const type = values.get('type');
  const start = values.get('start');
  const end = values.get('end');
  if (!Object.hasOwn(goalTypes, type) || !start || !end || end < start) {
    form.querySelector('.error').textContent = 'Escolha um tipo e informe um fim igual ou posterior ao início.';
    form.elements.end.focus();
    return;
  }
  const target = Number(values.get('target'));
  const actual = values.get('actual') === '' ? null : Number(values.get('actual'));
  const goal = { id: id || (globalThis.crypto?.randomUUID?.() || `goal-${Date.now()}`), type, start, end, target, actual };
  goals[clientId] = stored ? entries.map(item => item.id === id ? goal : item) : [goal, ...entries];
  closeAndRender('goal-edit', goal.id);
  save('Meta salva.');
}

function onboardingDialog(id, trigger) {
  const record = scheduleRecords[id];
  if (!record) return;
  const info = record.info ?? {};
  modal('Editar ficha de onboarding', `<form id="onboarding-form" class="edit-grid" data-client="${escapeHtml(id)}">
    ${Object.entries(onboardingFields).map(([name, label]) => `<label class="field">${label}<textarea name="${name}" maxlength="400">${escapeHtml(info[name] || (name === 'contact' ? catalog[id].owner : ''))}</textarea></label>`).join('')}
    <div class="form-actions">${button('close', 'Cancelar')}<button class="button" type="submit">Salvar ficha</button></div>
  </form>`, trigger);
}

function storeOnboarding(form) {
  const id = form.dataset.client;
  const values = new FormData(form);
  const info = Object.fromEntries(Object.keys(onboardingFields).map(key => [key, values.get(key).trim()]));
  scheduleRecords[id] = { ...scheduleRecords[id], info };
  closeAndRender('onboarding-edit', id);
  save('Ficha atualizada.');
}

function surveyDialog(id, trigger) {
  const record = scheduleRecords[id];
  if (!record?.completedAt) return;
  const survey = record.survey ?? {};
  modal('Registrar pesquisa pós-onboarding', `<form id="survey-form" class="edit-grid" data-client="${escapeHtml(id)}">
    <label class="field">Data de envio<input type="date" name="sent" min="${escapeHtml(record.completedAt)}" max="${Schedule.today}" value="${escapeHtml(survey.sent ?? Schedule.today)}" required></label>
    <label class="field">Nota da primeira pergunta<select name="rating">${choices([['', 'Sem resposta'], 1, 2, 3, 4, 5], survey.rating ?? '')}</select></label>
    <label class="field">Motivo informado pela oficina<textarea name="reason" maxlength="500">${escapeHtml(survey.reason ?? '')}</textarea></label>
    <div class="form-actions">${button('close', 'Cancelar')}<button class="button" type="submit">Salvar pesquisa</button></div>
  </form>`, trigger);
}

function storeSurvey(form) {
  const id = form.dataset.client;
  const values = new FormData(form);
  const survey = { sent: values.get('sent'), rating: values.get('rating') ? Number(values.get('rating')) : null, reason: values.get('reason').trim() };
  scheduleRecords[id] = { ...scheduleRecords[id], survey };
  closeAndRender('survey-edit', id);
  save('Pesquisa registrada.');
}

function openProfile(id, section) {
  if (!catalog[id]) return;
  if (currentView !== 'detail') priorView = currentView;
  if (!portfolio().some(client => client.id === id)) index = CS.latest;
  if (clientId !== id) campaignId = '';
  scheduleSection = '';
  detailSection = Object.hasOwn(detailSections, section) ? section : section === 'conversas' || priorView !== 'alerts' ? 'nota' : 'prioridades';
  clientId = id;
  navigation('detail');
  if (section === 'conversas') {
    const drawer = document.querySelector('#oficina-conversas');
    if (drawer) {
      drawer.open = true;
      drawer.querySelector('summary').focus();
    }
  }
}

function updateReview(key, resolve, trigger) {
  const client = portfolio().find(item => item.id === clientId);
  const panel = document.querySelector('#operation-reviews');
  if (!client || !panel) return;
  const records = reviewRecords(client.id);
  if (resolve ? records[key] || !client.adoption.gaps.some(item => item.key === key) : !Object.hasOwn(records, key)) return;
  const period = CS.weeks[index][0];
  const weeks = operationReviews[client.id] ??= {};
  const current = weeks[period] ??= {};
  if (resolve) current[key] = Schedule.today;
  else delete current[key];

  const openDrawers = [...panel.querySelectorAll('details[open]')].map(item => item.id);
  const focusDrawer = trigger.closest('details')?.id;
  panel.innerHTML = scoreBreakdown(client);
  for (const id of openDrawers) {
    const drawer = document.getElementById(id);
    if (drawer) drawer.open = true;
  }
  const next = (focusDrawer ? document.getElementById(focusDrawer)?.querySelector('summary') : panel.querySelector('[data-action="review-resolve"]')) ||
    panel.querySelector('#review-history summary') || document.querySelector('#review-title');
  next.focus({ preventScroll: true });
  save(resolve ? 'Verificação registrada como resolvida.' : 'Verificação reaberta.');
}

document.addEventListener('click', event => {
  const target = event.target.closest('[data-view], [data-action]');
  if (!target) return;
  if (target.dataset.view) {
    navigation(target.dataset.view);
    return;
  }
  const { action, value } = target.dataset;
  if (action === 'view') navigation(value);
  if (action === 'method') method(target);
  if (action === 'week') setPeriod(Number(value), 'chart');
  if (action === 'clear') {
    filters = { ...defaultFilters };
    render();
    workspace.querySelector('[data-filter="search"]')?.focus();
  }
  if (action === 'client') openProfile(value, target.dataset.section);
  if (action === 'health-history') healthHistory(value, target);
  if (action === 'review-resolve' || action === 'review-reopen') updateReview(value, action === 'review-resolve', target);
  if (action === 'new-client') newClientDialog(target);
  if (action === 'task-edit') taskDialog(value, target);
  if (action === 'onboarding-edit') onboardingDialog(value, target);
  if (action === 'survey-edit') surveyDialog(value, target);
  if (action === 'schedule-section' && Object.hasOwn(scheduleSections, value)) {
    scheduleSection = value;
    render();
    workspace.querySelector(`[data-action="schedule-section"][data-value="${value}"]`)?.focus({ preventScroll: true });
  }
  if (action === 'task-bucket' && Object.hasOwn(bucketLabels, value)) {
    taskBucket = value;
    if (currentView === 'tasks') {
      render();
      workspace.querySelector(`[data-action="task-bucket"][data-value="${value}"]`)?.focus({ preventScroll: true });
    } else navigation('tasks');
  }
  if (action === 'onboarding-close') {
    const completed = Schedule.closeOnboarding(scheduleRecords[value]);
    if (completed) {
      scheduleRecords[value] = completed;
      scheduleSection = 'post';
      render();
      workspace.querySelector('[data-action="schedule-section"][data-value="post"]')?.focus({ preventScroll: true });
      save('Onboarding concluído. O cronograma das quatro semanas já está disponível.');
    }
  }
  if (action === 'cycle-start') {
    const next = Schedule.startCycle(scheduleRecords[value]);
    if (next) {
      scheduleRecords[value] = next;
      render();
      main.focus({ preventScroll: true });
      save('Próximo ciclo iniciado.');
    }
  }
  if (action === 'goal-edit') goalDialog(value, target);
  if (action === 'whatsapp-done' && whatsappItems().some(item => item.id === value)) {
    whatsappReplies[value] = true;
    render();
    (workspace.querySelector('[data-action="whatsapp-done"]') || main).focus({ preventScroll: true });
    save('Retorno atualizado na demonstração.');
  }
  if (action === 'detail-section' && Object.hasOwn(detailSections, value)) {
    detailSection = value;
    render();
    workspace.querySelector(`[data-action="detail-section"][data-value="${value}"]`)?.focus({ preventScroll: true });
  }
  if (action === 'alert-focus') {
    filters = { ...filters, priority: '', alertArea: '', alertClient: '', alertType: '', alertState: 'Ativos' };
    navigation('alerts');
    const card = [...workspace.querySelectorAll('[data-alert-id]')].find(element => element.dataset.alertId === value);
    card?.focus();
    card?.scrollIntoView({ block: 'nearest' });
  }
  if (action === 'close') dialog.close();
  if (action === 'edit-data') editData(value, target);
  if (action === 'register') intervention(value, '', null, target);
  if (action === 'register-alert') {
    const alert = listAlerts().find(item => item.id === value);
    if (alert) intervention(alert.client, alert.id, null, target);
  }
  if (action === 'edit-intervention') {
    const item = interventions.find(entry => entry.id === value);
    if (item) intervention(item.client, item.alert, item, target);
  }
  if (action === 'print') window.print();
  if (action === 'export') exportReport();
});

document.addEventListener('input', event => {
  if (event.target.dataset.filter !== 'search') return;
  filters.search = event.target.value;
  document.querySelector('#client-table').innerHTML = clientTable();
});

document.addEventListener('change', event => {
  const field = event.target;
  if (field.form?.id === 'goal-form' && field.name === 'type') {
    field.form.elements.target.value = '';
    field.form.elements.actual.value = '';
    updateGoalFields(field.form);
  }
  if ('period' in field.dataset) setPeriod(Number(field.value), 'select');
  const cockpitFilter = field.dataset.cockpitFilter;
  if (cockpitFilter) {
    if (cockpitFilter === 'ads-channel') {
      adsChannel = field.value;
      campaignId = '';
    }
    if (cockpitFilter === 'campaign') campaignId = field.value;
    if (cockpitFilter === 'whatsapp') whatsappFilter = field.value;
    if (cockpitFilter === 'connections') connectionFilter = field.value;
    render();
    workspace.querySelector(`[data-cockpit-filter="${cockpitFilter}"]`)?.focus({ preventScroll: true });
  }
  const key = field.dataset.filter;
  if (key && key !== 'search') {
    filters[key] = field.value;
    if (currentView === 'clients') document.querySelector('#client-table').innerHTML = clientTable();
    else {
      render();
      workspace.querySelector(`[data-filter="${key}"]`)?.focus({ preventScroll: true });
    }
  }
});

document.addEventListener('keydown', event => {
  if ((event.key === ' ' || event.key === 'Enter') && event.target.dataset.action === 'week') {
    event.preventDefault();
    setPeriod(Number(event.target.dataset.value), 'chart');
  }
});

dialog.addEventListener('close', () => {
  if (modalSource?.isConnected) modalSource.focus({ preventScroll: true });
  modalSource = null;
});

dialog.addEventListener('submit', event => {
  event.preventDefault();
  if (event.target.id === 'scenario-form') storeScenario(event.target);
  if (event.target.id === 'intervention-form') storeIntervention(event.target);
  if (event.target.id === 'new-client-form') storeNewClient(event.target);
  if (event.target.id === 'task-form') storeTask(event.target);
  if (event.target.id === 'goal-form') storeGoal(event.target, event.submitter?.value === 'remove');
  if (event.target.id === 'onboarding-form') storeOnboarding(event.target);
  if (event.target.id === 'survey-form') storeSurvey(event.target);
});

render();
