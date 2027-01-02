/** Écran tactile : pas de survol, donc repères plus gros et aide différente. */
export const isTouch = matchMedia('(pointer: coarse)').matches;
/** Téléphone ou petite tablette : ressources allégées (dossier public/mobile). */
export const isPhone = isTouch && Math.min(screen.width, screen.height) <= 820;

/** Un écran étroit montre moins de largeur : on ouvre l'angle de vue pour compenser. */
export const adaptFov = (fov: number, aspect: number): number => (aspect >= 1 ? fov : Math.min(82, fov * (1 + (1 - aspect) * 0.8)));
