import { canvas } from '../engine/paper';

/** Dessine le papier et le carton de l'interface, puis les expose au CSS. */
export function paperTextures(): void {
  const make = (name: string, base: string, dark: string, fibre: number) => {
    const [c, g] = canvas(700, 700);
    g.fillStyle = base; g.fillRect(0, 0, 700, 700);
    for (let i = 0; i < 26; i++) { const x = Math.random() * 700, y = Math.random() * 700, r = 60 + Math.random() * 200, f = g.createRadialGradient(x, y, 0, x, y, r); f.addColorStop(0, `rgba(${i % 2 ? dark : '255,248,226'},${0.03 + Math.random() * 0.06})`); f.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(0, 0, 700, 700); }
    for (let i = 0; i < fibre; i++) { g.save(); g.translate(Math.random() * 700, Math.random() * 700); g.rotate(Math.random() * 6.3); g.fillStyle = `rgba(${Math.random() > 0.5 ? dark : '255,250,235'},${0.03 + Math.random() * 0.1})`; g.fillRect(0, 0, 1 + Math.random() * 7, 0.8); g.restore(); }
    c.toBlob((b) => { if (b) document.documentElement.style.setProperty(name, `url(${URL.createObjectURL(b)})`); }, 'image/jpeg', 0.85);
  };
  make('--papier', '#dccfb0', '96,64,28', 5200);
  make('--carton', '#a98556', '52,30,12', 9000);
}
