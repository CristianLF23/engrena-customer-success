# Customer Success da Engrena

Dashboard de demonstração com ranking de saúde, tarefas, onboarding, rotina de quatro semanas, retornos de WhatsApp, mídia paga e acompanhamento do atendimento. A base contém oito oficinas fictícias. É possível testar novas fichas, concluir tarefas, editar metas e registrar o CSAT no navegador.

- [Abrir a demonstração no navegador](https://cristianlf23.github.io/engrena-customer-success-demo/).
- [Abrir o arquivo do dashboard no repositório](engrena/customer-success/output/dashboard/Dashboard%20Customer%20Success%20Engrena.html). Baixe o HTML pelo botão de download do GitHub e abra no navegador.
- [Documentação técnica para implementação](DOCUMENTACAO-TECNICA.md). Inclui todas as fórmulas, contrato dos dados, regras de alertas, resultados esperados e orientações para ligar o painel às fontes reais.
- [Código-fonte](engrena/customer-success/source/dashboard). O HTML entregue é autônomo, pode ser aberto sem conexão e usa armazenamento local no navegador.

## Manual e fichas operacionais

- [Manual revisado de Customer Success (PDF)](engrena/customer-success/output/pdf/engrena-customer-success-playbook.pdf). Responsabilidades, onboarding de 30 dias e rotina de acompanhamento com o dashboard.
- [Ficha de Onboarding (Word)](engrena/customer-success/output/word/Ficha%20de%20Onboarding.docx). Registra cadastro, metas, treinamento, testes e decisões até o Dia 30.
- [Ficha de Report (Word)](engrena/customer-success/output/word/Ficha%20de%20Report.docx). Organiza a revisão semanal ou mensal, com indicadores e próximos passos.
- [Ficha de Intervenção (Word)](engrena/customer-success/output/word/Ficha%20de%20Interven%C3%A7%C3%A3o.docx). Registra o problema, a ação combinada, o responsável, o prazo e a evidência de conclusão.

## Gerar o HTML a partir do código

Na raiz do repositório, com Node.js local, execute:

```sh
node engrena/customer-success/source/dashboard/build.cjs
```

O build reúne a estrutura HTML, o CSS, os modelos de saúde, cronograma e anúncios, o JavaScript da interface e o SVG da Engrena incluído aqui. Ele grava o HTML em `engrena/customer-success/output/dashboard/`. Para a demonstração, basta abrir o HTML entregue.

SHA-256 do HTML da demonstração: `64b2949cbf4ccdd320f9a7df1cd3d04c09e260cb0f6cc945cad39977c7513bea`.
