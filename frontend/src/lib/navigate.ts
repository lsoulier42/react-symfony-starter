/**
 * Redirection pleine page (rechargement complet).
 *
 * Isolée dans son module pour que l'intercepteur axios puisse être testé sans
 * déclencher de vraie navigation (jsdom refuse de remplacer `location`).
 */
export function navigateTo(path: string): void {
  window.location.assign(path);
}
