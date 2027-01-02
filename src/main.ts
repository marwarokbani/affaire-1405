import './style.css';
import { SoundPlayer } from './audio/SoundPlayer';
import { isTouch } from './core/device';
import type { GameContext } from './core/GameContext';
import { GameManager } from './core/GameManager';
import { InputController } from './core/InputController';
import textes from './data/textes.json';
import { uTime } from './engine/atmosphere';
import { hdri } from './engine/Assets';
import { Engine } from './engine/Engine';
import { loadFonts } from './engine/paper';
import { OpeningState } from './states/OpeningState';
import { UI } from './ui/UI';
import { Warehouse } from './world/Warehouse';

async function main(): Promise<void> {
  document.documentElement.classList.toggle('touch', isTouch);
  const loader = document.getElementById('loader')!, bar = loader.querySelector('i')!;
  loader.querySelector('p')!.textContent = textes.loading;
  await loadFonts();
  const engine = new Engine(document.getElementById('scene') as HTMLCanvasElement);
  const sound = new SoundPlayer();
  const ui = new UI(document.getElementById('ui')!, engine, sound);
  const warehouse = new Warehouse(engine.scene);
  const ctx: GameContext = { game: GameManager.getInstance(), engine, ui, sound, warehouse };
  await warehouse.build((r) => { bar.style.transform = `scaleX(${r * 0.8})`; });
  // Indices et suspects sont créés ici : sinon l'image se fige à la première entrée dans une pièce.
  for (const c of Object.values(warehouse.cases)) { c.prepare(() => engine.refreshShadows(0.1)); await new Promise((r) => setTimeout(r)); }
  warehouse.markDetails();
  await engine.prewarm(warehouse.deskRig, warehouse.root.position);
  bar.style.transform = 'scaleX(1)';
  // Les éclairages des pièces arrivent en arrière-plan, pour entrer sans attendre.
  for (const c of Object.values(warehouse.cases)) void hdri(c.factory.createLighting().hdri);

  engine.onTick((dt, time) => { uTime.value = time; ctx.game.state?.update(dt); });
  new InputController(document.getElementById('scene')!, ctx);

  // Les navigateurs exigent un geste avant de jouer du son : le chargement se termine par un clic.
  loader.classList.add('ready');
  loader.querySelector('p')!.textContent = textes.clickToEnter;
  loader.addEventListener('click', () => { loader.classList.add('gone'); ctx.game.changeState(new OpeningState(ctx)); }, { once: true });
  if (import.meta.env.DEV) (window as unknown as { jeu: GameContext }).jeu = ctx; // pour les tests automatiques
}

main().catch((e: unknown) => {
  console.error(e);
  document.querySelector('#loader p')!.textContent = `${textes.loadError}: ${e instanceof Error ? e.message : e}`;
});
