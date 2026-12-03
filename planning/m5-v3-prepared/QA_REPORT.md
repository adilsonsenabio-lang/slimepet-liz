# Brotinho V3 — piloto técnico de sprites

**Escopo:** Issue #41, somente `idle`, `comer`, `walk_direita` e `pulo`. Preparação isolada em `planning/m5-v3-prepared/`; nenhum arquivo de runtime, save, `main`, arte aprovada ou outra Issue foi alterado. Os derivados são propostas técnicas e não constituem novo aceite artístico.

## Fonte e integridade

- Fonte única: `Sprites Slime Evolução(2).zip`, 130.946.966 bytes; SHA-256 `0defc8b5a481c53ff3ef448096c701dd981b46cf05152102ae28e90ec4bf6fe5`.
- Os quatro PNGs foram extraídos da fonte, sem modificar os originais, e seus SHA-256 coincidem com `art-backup/v3/inventario.json` no HEAD verificado da branch `art-backup-v3` (`d9ec839886bb2a24056b722ade131ce43c556df6`). Os hashes individuais estão no `manifest.json`.
- Cada folha mede 1402×1122, com 20 quadros na grade 5×4. A ordem original foi mantida. Os limites de cada célula e os hashes de origem estão registrados no manifesto.

## Saídas

Para cada ação, há atlas PNG RGBA em 128×128 por quadro (2560×128) e alternativa 256×256 por quadro (5120×256), GIF de prévia com 20 quadros e 120 ms por quadro, duas folhas de QA em fundo claro/escuro por resolução e uma comparação antes/depois dos 20 quadros em 128 px. O intervalo do GIF é provisório e serve apenas para prévia.

Foi aplicado recorte de célula e redimensionamento nearest-neighbor. Não houve redesenho, interpolação, desfoque, quantização das saídas PNG ou alteração de cor. Em `idle`, `comer` e `walk_direita`, o maior componente com alpha ≥128 foi centralizado horizontalmente e alinhado à linha-base; em `pulo`, o eixo horizontal foi centralizado e a posição vertical original foi preservada para manter a altura do salto e as sombras. Para não cortar conteúdo visível, deslocamentos são limitados pelas bordas dos pixels com alpha ≥16; pixels de alpha 1–15 que caem fora da célula após alinhamento são descartados como resíduo de borda de baixa opacidade. O manifesto registra deslocamentos, recortes, pivôs e caixas por quadro. A GIF, por limitação do formato, usa paleta global de 255 cores, transparência binária e matte `#eeeeee` para pixels parcialmente transparentes; os PNGs são as fontes de qualidade e transparência.

## Verificações realizadas

- `python planning/m5-v3-prepared/build_pilot.py`: gerou os 8 atlas e validou dimensões, modo RGBA e 20 quadros não vazios por atlas.
- Verificação independente: os quatro hashes de entrada conferem com o inventário remoto; oito atlas têm dimensões corretas e os 160 quadros permanecem não vazios; nenhum pixel com alpha ≥16 foi cortado na estabilização. Os quatro GIFs têm 20 quadros, 120 ms por quadro e transparência real conferida nas prévias.
- Revisão visual das 20 poses originais e derivadas, nos dois tamanhos e sobre fundos claro/escuro. As poses e efeitos intencionais permanecem na ordem original. Foram ampliadas para inspeção as margens próximas às divisões: Brotinho `idle` quadro 9, `pulo` quadro 10 e `walk_direita` quadro 11 têm conteúdo a 2–3 px do limite nominal, sem corte aparente nem mistura visual de quadros vizinhos.
- A folha 128 px perde detalhe fino de brilho e contorno em relação à alternativa 256 px; ambas permanecem disponíveis para revisão técnica. A comparação não substitui teste de integração no leitor do jogo.
- Os ajustes de alinhamento tiveram clamp em 1/20 quadros de `comer` (256), 3/20 e 4/20 de `walk_direita` (128/256) e 2/20 e 3/20 de `pulo` (128/256); os demais não precisaram clamp. Os pivôs e posições resultantes ficam por quadro no manifesto.
- `python -m json.tool planning/m5-v3-prepared/manifest.json` e `git diff --check` foram executados.

## Limites e dependências

Não houve teste no runtime, leitor de sprites, Android físico ou dispositivo móvel; nenhuma integração foi feita. A cadência final e a escolha entre 128/256 dependem de revisão técnica/artística e do contrato do leitor. Nenhum outro personagem ou ação foi preparado; lote restante exige tarefa própria após revisão deste piloto. A revisão do Head Coach/proprietário permanece pendente.
