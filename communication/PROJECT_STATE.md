# Estado compartilhado — slimepet-liz

- Inicialização do protocolo v1: 2026-11-29.
- Estado inicial: AGENTS.md existente descreve base HTML offline e tarefas em task_slimepet.md. Conferir arquivos reais e estado antes de implementar; preservar regras de save e arte.
- Última tarefa: configuração documental da colaboração ChatGPT/Codex; nenhuma alteração funcional solicitada nesta etapa.
- Implementação e testes do jogo: não executados nesta configuração.
- Próxima ação: consultar Issues e histórico, selecionar tarefa autorizada e registrar entrega no PR.

## Atualização pelos agentes
Registre data, Issue/PR, branch/SHA, estado, testes reais, decisões e pendências. Não confunda proposta com trabalho concluído.

## Colaboração v2
Protocolo ampliado para ChatGPT, Work e Codex. Nenhuma tarefa de jogo foi executada por esta configuração. Autorizações já existentes permanecem válidas; novas tarefas Work exigem Issue própria autorizada. Sem gatilho automático configurado.

## Colaboração V3 — Head Coach
Mandato operacional registrado: ChatGPT coordena e delega tarefas; Work e Codex podem modificar código e demais arquivos dentro do escopo autorizado, com testes e PR. Autorizações estratégicas e aprovação de merge/publicação permanecem com o proprietário. Nenhuma tarefa funcional foi iniciada por esta atualização documental. Gatilho automático ainda não configurado; consultar Issues e protocolo V3 para o próximo trabalho.

## 30/11/2026 — Nova fase
Plano de evolução aprovado como objetivo pelo proprietário, registrado no épico #2. #1 Codex valida ambiente; #3 Work audita produto V41-R9; #4 Criativo prepara conceitos; #5 ChatGPT-EXEC especifica M1; #6 Codex implementa M1 após revisão e liberação. Nenhum código ou arte alterado, nenhum teste de jogo nesta configuração. Protocolo V5 proposto em PR administrativo. Agendamento e ambiente dos executores devem ser verificados separadamente. Não interferir em MiniMundos ou Meu Pequeno Pet V84.


## 30/11/2026 — Issue #1, validação do ambiente Codex

- Branch analisada `main`, SHA `8251f19b3b1b295b34d02261ef64d37afdc63098`. A cópia de trabalho original estava no SHA `03de1eb33d934af7c7183fe59dc6f25e7d1bdf90` e tinha alterações locais. A verificação do SHA remoto ocorreu em clone separado.
- No Windows com Node.js v24.21.0, passaram `node --check src/slimepet.js`, `node scripts/build.mjs` e `node scripts/build.mjs --pages`. As duas saídas tiveram o mesmo SHA-256 `60E1A8C14FC09C73A5C74B3070A90EFE8D1753E6F44D741B03D027632C3CC95C`.
- A auditoria do ambiente cobriu sintaxe e build. A validação de jogabilidade, saves e dispositivos da V41-R9 pertence à Issue #3 (M0).
- PR documental da Issue #1 em revisão. A execução da Issue #6 aguarda M0, Issue #5 e liberação expressa do Head Coach.

## 30/11/2026 — Work, Issue #3 em revisão

- Auditoria M0 da V41-R9 na branch `work/issue-3`. Base executada: `8251f19b3b1b295b34d02261ef64d37afdc63098`.
- Resultado em `TESTES_V41_R9.md`: build offline idêntico ao do Pages, Chromium móvel offline em 320/390/430 px, migração V30 e Guardião 0.4 com dados sintéticos e 12 de 12 folhas do bebê presentes.
- A caminhada esquerda tem folha própria e dois quadros de repouso diferem do espelho. O seletor de fauna contém erro de texto. Android físico e validação artística integral pendentes.
- Revisão do Head Coach pendente. A liberação da M1 segue pela Issue #6.

## 30/11/2026 — Revisão Head Coach
- #1 e #3 aceitas para continuidade; #5 concluída, #6 autorizada. PRs #8 e #9 autorizados pelo proprietário; preservados ambos os relatórios. Diferença de hash entre plataformas permanece em investigação; Android físico pendente. Nenhuma alteração funcional neste PR.

## 01/12/2026 — Organização V6 autorizada pelo proprietário
Head Coach assume conceitos, direção artística e contratos #17/#23; Work produção artística e validação; Codex engenharia. Antigos executores Criativo e ChatGPT-EXEC deixam de ser elegíveis somente neste repo. Seis idles aprovados no PR #25, não integrados; M2 #27/#30 aguarda reteste instrumentado #28. Piloto complexo limitado antes de lote maior; aprovação artística/merge/publicação continuam com proprietário. Issues e épico #2 são a fonte de estado atual; sem alteração de runtime, automação compartilhada ou outro projeto.
