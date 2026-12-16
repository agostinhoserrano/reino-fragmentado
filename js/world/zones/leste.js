// As três ilhas do leste (Colinas das Travessias, Fortaleza do Eclipse, Castelo da Aurora) reunidas num módulo só para o main.js:
// constrói as zonas, o sol eclipsado e a coluna de luz (na cena, visíveis de longe), o coração/raios do Castelo, e aplica o estado do jogo.
import { buildColinas } from './colinas.js?v=d39fd54fb3';
import { buildFortaleza, createEclipseSky } from './fortaleza.js?v=d39fd54fb3';
import { buildCastelo } from './castelo.js?v=d39fd54fb3';

export function buildLeste({ collision, mats, scene }) {
  const colinas = buildColinas({ collision, mats }), eclipse = buildFortaleza({ collision, mats }), castelo = buildCastelo({ collision, mats });
  const sky = createEclipseSky();
  scene.add(colinas.group, eclipse.group, castelo.group, sky, castelo.sky);
  const zones = { colinas, eclipse, castelo };
  return {
    ...zones, zones, sky,
    groups: [colinas.group, eclipse.group, castelo.group],
    stations: [...colinas.stations, ...eclipse.stations, ...castelo.stations],
    lanterns: [...colinas.lanterns, ...eclipse.lanterns, ...castelo.lanterns],
    update(t, dt, cam) {
      for (const z of Object.values(zones)) if (z.group.visible) z.update(t, dt, cam);
      sky.userData.update(t); if (castelo.sky.visible) castelo.sky.userData.update(t);
    },
    setDensity(d, td) { for (const z of Object.values(zones)) z.setDensity(d, td); },
    /** Estado salvo: núcleo entregue (E17) apaga a parede violeta e a coluna de luz; Coração recomposto (E18) acende o Castelo. */
    applyState(engine, state) {
      const nuc = engine.isDone('E17'); eclipse.setNucleo(nuc); sky.userData.beam.visible = !nuc;
      castelo.setCoracao(Boolean(state.s.coracaoRecomposto));
    },
    onUnlock(u) { if (u === 'road:ponte-aurora') { eclipse.setNucleo(true); sky.userData.beam.visible = false; } },
  };
}
