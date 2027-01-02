import { Howl, Howler } from 'howler';

const LOOPS = ['pluie', 'feu', 'ambiance_entrepot', 'ambiance_bureau', 'ambiance_musee', 'ambiance_banque'] as const;
const EFFECTS = ['papier', 'objet', 'ecran', 'ouvrir', 'porte', 'pas', 'clic', 'tampon', 'lampe', 'tonnerre', 'sting', 'resolu', 'echec', 'indice'] as const;
export type LoopName = (typeof LOOPS)[number];

/** Ambiances en boucle avec fondus, et effets ponctuels. */
export class SoundPlayer {
  private sounds = new Map<string, Howl>();
  private active = new Map<string, number>();
  muted = localStorage.getItem('1405-muet') === '1';

  constructor() {
    for (const n of LOOPS) this.sounds.set(n, new Howl({ src: [`audio/${n}.wav`], loop: true, volume: 0 }));
    for (const n of EFFECTS) this.sounds.set(n, new Howl({ src: [`audio/${n}.wav`], volume: 0.6 }));
    Howler.mute(this.muted);
  }

  play(name: string, volume = 0.6): void {
    const s = this.sounds.get(name);
    if (s) s.volume(volume, s.play());
  }

  /** Remplace l'ambiance : ce qui n'est pas demandé s'éteint en fondu. */
  ambience(mix: Partial<Record<LoopName, number>>, fade = 1800): void {
    for (const name of LOOPS) {
      const howl = this.sounds.get(name)!;
      const target = mix[name] ?? 0;
      let id = this.active.get(name);
      if (id === undefined) {
        if (!target) continue;
        id = howl.play();
        this.active.set(name, id);
        howl.volume(0, id);
      }
      howl.fade(howl.volume(id) as number, target, fade, id);
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    localStorage.setItem('1405-muet', this.muted ? '1' : '0');
    Howler.mute(this.muted);
    return this.muted;
  }
}
