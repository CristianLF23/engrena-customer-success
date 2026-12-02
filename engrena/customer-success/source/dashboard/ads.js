/*
 * Fictional advertising data for the Customer Success dashboard demo.
 * This module deliberately has no network or model dependency: a real adapter
 * can replace the fixtures later without changing the dashboard contract.
 */
const Ads = (() => {
  const weeks = [
    ['2026-10-26', '2026-11-01', '26 out a 1 nov'],
    ['2026-11-02', '2026-11-08', '2 a 8 nov'],
    ['2026-11-09', '2026-11-15', '9 a 15 nov'],
    ['2026-11-16', '2026-11-22', '16 a 22 nov'],
  ];
  const latest = weeks.length - 1;

  const campaignNames = {
    c1: [['Google', 'Atlas | Oficina em destaque'], ['Meta', 'Atlas | Diagnóstico de atendimento']],
    c2: [['Google', 'Horizonte | Revisão preventiva'], ['Meta', 'Horizonte | Agende sua revisão']],
    c3: [['Google', 'Impulso | Busca por manutenção'], ['Meta', 'Impulso | Mais pedidos de orçamento']],
    c4: [['Google', 'Rota | Serviços para seu carro'], ['Meta', 'Rota | Agenda aberta']],
    c5: [['Google', 'Circuito | Cuidado automotivo'], ['Meta', 'Circuito | Atendimento próximo']],
    c6: [['Google', 'Ponto | Primeira visita'], ['Meta', 'Ponto | Conheça a oficina']],
    c7: [['Google', 'Nexo | Revisão e diagnóstico'], ['Meta', 'Nexo | Fale com a equipe']],
    c8: [['Google', 'Eixo | Serviços automotivos'], ['Meta', 'Eixo | Diagnóstico gratuito']],
  };

  // Each nested array is ordered by the four current CS.weeks. Values are
  // impressions, clicks, conversions and spend in cents, respectively.
  const fixture = {
    c1: [
      [[10600, 318, 21, 74200], [6900, 179, 10, 33800]],
      [[11300, 347, 25, 81600], [7200, 196, 13, 39700]],
      [[12100, 389, 29, 89400], [7600, 214, 15, 44500]],
      [[12800, 422, 34, 96200], [8100, 229, 18, 48300]],
    ],
    c2: [
      [[9200, 241, 12, 61100], [6400, 155, 7, 33200]],
      [[9700, 254, 14, 63600], [6600, 161, 8, 34800]],
      [[10100, 263, 13, 68100], [6900, 170, 9, 37100]],
      [[10600, 271, 15, 70400], [7100, 176, 8, 38500]],
    ],
    c3: [
      [[8800, 202, 6, 58700], [5400, 143, 0, 29400]],
      [[9100, 207, 7, 61200], [5700, 151, 0, 31500]],
      [[9400, 214, 5, 63900], [6000, 160, 0, 34200]],
      [[9600, 219, 4, 65500], [6200, 164, 0, 35900]],
    ],
    c4: [
      [[5100, 132, 8, 29600], [3900, 98, 5, 22100]],
      [[5400, 142, 9, 31100], [4100, 105, 6, 23700]],
      [[5700, 151, 11, 32900], [4300, 113, 7, 25100]],
      [[6000, 166, 13, 35100], [4500, 121, 8, 26900]],
    ],
    c5: [
      [[7200, 186, 15, 43800], [5100, 124, 9, 27900]],
      [[7500, 199, 16, 46100], [5300, 132, 10, 29400]],
      [[7900, 213, 18, 48700], [5500, 139, 11, 31100]],
      [[8200, 227, 20, 51200], [5800, 147, 12, 32900]],
    ],
    c6: [
      [null, null],
      [null, null],
      [[1900, 41, 1, 11800], [1200, 26, 0, 7900]],
      [[3400, 79, 3, 19600], [2200, 44, 1, 12100]],
    ],
    c7: [
      [[6300, 158, 9, 40100], [4400, 112, 6, 26800]],
      [[6600, 166, 10, 42300], [4600, 117, 7, 28100]],
      [[6900, 174, 11, 44800], [4800, 123, 8, 29500]],
      [[7100, 181, 12, 46900], [5000, 129, 8, 30900]],
    ],
    // c8 intentionally has no source data for the selected period.
    c8: [null, null, null, null],
  };

  const finiteNonNegative = value => Number.isFinite(value) && value >= 0 ? value : 0;
  const round = (value, digits = 2) => {
    const factor = 10 ** digits;
    return Math.round(value * factor) / factor;
  };

  function periodAt(periodIndex) {
    const index = periodIndex === undefined || periodIndex === null ? latest : Number(periodIndex);
    return Number.isInteger(index) && index >= 0 && index < weeks.length ? index : latest;
  }

  function aggregate(rows) {
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const totals = rows.reduce((sum, row) => ({
      impressions: sum.impressions + finiteNonNegative(Number(row.impressions)),
      clicks: sum.clicks + finiteNonNegative(Number(row.clicks)),
      conversions: sum.conversions + finiteNonNegative(Number(row.conversions)),
      spendCents: sum.spendCents + finiteNonNegative(Number(row.spendCents)),
    }), { impressions: 0, clicks: 0, conversions: 0, spendCents: 0 });
    return {
      ...totals,
      ctr: totals.impressions > 0 ? round(totals.clicks / totals.impressions * 100) : null,
      conversionRate: totals.clicks > 0 ? round(totals.conversions / totals.clicks * 100) : null,
      cpaCents: totals.conversions > 0 ? round(totals.spendCents / totals.conversions) : null,
    };
  }

  function campaigns(clientId, periodIndex) {
    const index = periodAt(periodIndex);
    const names = campaignNames[clientId];
    const period = fixture[clientId]?.[index];
    if (!names || !period) return [];
    return period.flatMap((metrics, campaignIndex) => {
      if (!metrics) return [];
      const [channel, name] = names[campaignIndex];
      const [impressions, clicks, conversions, spendCents] = metrics;
      return [{
        id: `${clientId}-${channel.toLowerCase()}-${campaignIndex + 1}`,
        name,
        channel,
        impressions,
        clicks,
        conversions,
        spendCents,
      }];
    });
  }

  function accounts(clientList, periodIndex) {
    const clients = Array.isArray(clientList) ? clientList : [];
    return clients.map(client => {
      const clientId = typeof client === 'string' ? client : client?.id;
      const rows = campaigns(clientId, periodIndex);
      return { clientId, campaigns: rows, totals: aggregate(rows) };
    });
  }

  const metrics = {
    impressions: 'Exibições dos anúncios',
    clicks: 'Cliques no anúncio',
    conversions: 'Conversões atribuídas ao anúncio',
    spendCents: 'Investimento em centavos',
    ctr: 'Cliques ÷ impressões × 100',
    conversionRate: 'Conversões ÷ cliques × 100',
    cpaCents: 'Investimento ÷ conversões',
  };

  return { weeks, latest, metrics, campaigns, accounts, aggregate };
})();

if (typeof module !== 'undefined' && module.exports) module.exports = Ads;
