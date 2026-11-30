# M5 — Guia conceitual das seis formas Criança (Issue #4)
30/11/2026 · proposta para revisão, não arte final.
Base: épico #2, diretriz artística V5, AGENTS.md e src/slimepet.js na main. MODEL.actors referencia idle, walk_direita/esquerda, pulo, comer, beber, banho, dormir, feliz, triste, apaixonado e doente_v29; STAGE_SPRITE_MANIFEST contém mapas vazios para bebe/jovem/adulto. M0 #3 reportou 12/12 folhas bebê. Não regenerar essas folhas. Inspeção textual das referências, não inspeção visual dos PNGs.

## Identidade
Cute Modern Pixel Art / Hi-Bit / Cozy Fantasy. Contorno escuro colorido, volumes em clusters, luz superior esquerda, olhos expressivos com brilho, boca pequena e linguagem emocional afetuosa. A continuidade é afetiva, não obrigação de cor ou anatomia. Seis silhuetas distintas mesmo em monocromia. Paletas propostas (contorno, sombra, meio, luz, brilho, acento), sujeitas a comparação visual com o bebê.

| Forma / afinidade | Silhueta e motivo | Paleta hex | Idle piloto |
|---|---|---|---|
| Brotinho / natureza | bulbo arredondado com duas folhas assimétricas integradas ao topo, base larga | #294B38 #478A50 #79C96B #B6E69A #F0FFD8 #E5B65B | respiração do bulbo, folhas atrasam e retornam |
| Docinho / doçura | corpo creme-rosa em três lóbulos macios, topo em espiral curta de glacê | #743D59 #C76C91 #F3A9B8 #FFD5D5 #FFF4E9 #A66BCE | compressão suave, espiral inclina e recupera |
| Marolinha / água | gota azul com crista lateral de onda e base ondulada, sem cauda longa | #244D78 #377EB8 #65C9E6 #A8ECF4 #F0FFFF #D3B9F4 | onda interna percorre corpo, crista oscila |
| Coraçãozinho / afeto | corpo coração arredondado com dois lóbulos, base estável e bochechas | #793B65 #B85A8A #EA87AC #FFC0D3 #FFF0F4 #F5C56B | lóbulos expandem discretamente, pisca |
| Lunazinha / sonho | corpo lilás em crescente suave, ponta curta superior e estrela pequena encaixada | #44376C #7560AA #A99AE2 #D6C9F8 #F9F3FF #F7D98A | ponta relaxa, estrela acompanha sem halo |
| Faisquinha / aventura | corpo âmbar com topo em zigue-zague arredondado e duas pontas laterais curtas | #74462D #C77B36 #F4B64E #FFE28B #FFF6D3 #E87B65 | antecipa pequeno impulso sem sair do chão, pontas flexionam |

## Piloto e contrato de produção
Uma folha idle por forma antes de qualquer lote. 20 células de 128×128 em linha (2560×128), PNG RGBA, fundo transparente, centro x64, base y102 (último pixel opaco do corpo em y102, convenção proposta a confirmar), envelope do corpo e ornamentos até 86×68. Sem dupla escala, halo, texto ou sombra incorporada. 10 FPS inicial, pelo menos 7 poses distintas; quadros 1 e 20 mesma pose neutra; 2–5 inspiração, 6–9 ápice e movimento secundário, 10–12 piscar, 13–17 expiração, 18–20 retorno. Variar fase e amplitude por forma, não só deslocar a imagem. Olhos simétricos no frontal, sem deformação isolada. Manifesto por forma com id estável conforme contrato #5, ação, frames, frameWidth, frameHeight, fps, anchor e caminho; nomes definitivos alinhados ao Codex, sem alterar runtime nesta tarefa.

## Critérios de revisão futura
1. Validar dimensões, alpha, limites por célula, âncora e ausência de pixels de célula vizinha; conferir sete poses reais e fechamento do loop.
2. Inspecionar a 1x e 2x nearest, em fundos claro/escuro e nos cenários reais; distinguir seis silhuetas sem cor e sem rótulo. Verificar legibilidade a 320/390/430 px, sem depender de texto.
3. Comparar com bebê aprovado: olhos, expressão, clusters e acabamento, não copiar silhueta obrigatoriamente. Revisar com proprietário antes de lote.
4. Após aprovação, produzir por forma walk direita/esquerda espelhada (revisar assimetrias), pulo, comer, beber, banho, dormir, feliz, triste, apaixonado, doente_v29. Fallback idle/feliz da própria forma somente para ações sem semântica crítica; saúde/cuidado não deve parecer concluído por fallback. Sem mudanças de save, XP, necessidades, fauna ou STORE nesta fase.
5. Evolução normal apresenta até duas opções por afinidade, sem raridade competitiva, pressão ou perda; todas igualmente acolhedoras. Não alterar lógica #6.

## Evidência e limites
Conferência documental e de referências no código realizada. Nenhum PNG, GIF, teste de renderização, Android físico ou build executado. Propostas de paleta, silhueta, timing e âncora não são aceite. Revisão visual dos sprites existentes e seis pilotos ainda necessários; entrega parcial conceitual, não conclusão integral da arte. Não alterar arquivos compartilhados de estado durante PRs concorrentes.
