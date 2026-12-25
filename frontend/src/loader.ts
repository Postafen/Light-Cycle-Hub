/**
 * Loads the card once Home Assistant's own app is there.
 *
 * Home Assistant replaces the browser's registry of custom elements while it starts. A card that
 * registers before that is lost, and shows as "Configuration error" on some page loads.
 */
const ready = Promise.race([
  customElements.whenDefined("home-assistant"),
  new Promise((done) => setTimeout(done, 10000)), // other apps that show dashboards
]);

void ready.then(() => import(new URL(`./light-cycles-card.js${new URL(import.meta.url).search}`, import.meta.url).href));

export {};
