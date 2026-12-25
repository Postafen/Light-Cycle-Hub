/** Home Assistant loads its form elements only when an editor needs them: ask for one. */
let loading: Promise<void> | undefined;

export function loadHaForm(): Promise<void> {
  if (customElements.get("ha-form")) return Promise.resolve();
  loading ??= (async () => {
    const w = window as unknown as {
      loadCardHelpers?: () => Promise<{ createCardElement(config: unknown): HTMLElement }>;
    };
    const helpers = await w.loadCardHelpers?.();
    const card = helpers?.createCardElement({ type: "entities", entities: [] });
    if (!card) return;
    await customElements.whenDefined("hui-entities-card");
    await (card.constructor as unknown as { getConfigElement?: () => Promise<unknown> }).getConfigElement?.();
    await customElements.whenDefined("ha-form");
  })();
  return loading;
}
