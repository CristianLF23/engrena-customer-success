# Customer Success da Engrena

Dashboard de demonstração para acompanhar a saúde operacional de 0 a 100, com nove critérios de trabalho humano, pontos perdidos e orientações de revisão. Kanban e pós-venda automático dão contexto à operação. A base contém oito oficinas fictícias e quatro semanas de exemplo.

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

O build reúne a estrutura HTML, o CSS, o modelo, o JavaScript da interface e o SVG da Engrena incluído aqui. Ele grava o HTML em `engrena/customer-success/output/dashboard/`. Para a demonstração, basta abrir o HTML entregue.

SHA-256 do HTML da demonstração: `51e6813c5806516b76d81bfc1c1870ded2dbeef18ba83d8e57df4f562da0b3ea`.
