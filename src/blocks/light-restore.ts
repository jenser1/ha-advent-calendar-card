import type { EffectCall, HomeAssistant } from '../types';
import { runEffects, type EffectVariables } from './effect';

/**
 * Stellt Lampen nach einem Lichteffekt zurück: nach Ablauf der Dauer oder sofort, wenn die Seite
 * vorher verschwindet (App geschlossen, Handy gesperrt, Tab gewechselt). Danach läuft in der Karte
 * womöglich kein Timer mehr – die Lampe bliebe sonst an.
 */
interface PendingLight {
  hass: HomeAssistant;
  /** Aufruf, der den ursprünglichen Zustand herstellt. */
  back: EffectCall;
  variables: EffectVariables;
  /** Fehlt, solange das Einschalten noch läuft oder nachdem das Zurückstellen gescheitert ist. */
  timer?: ReturnType<typeof setTimeout>;
  /** Das Einschalten ist noch nicht bestätigt. */
  starting: boolean;
}

const pendingLights = new Map<string, PendingLight>();

function stopTimer(pending: PendingLight): void {
  clearTimeout(pending.timer);
  pending.timer = undefined;
}

async function restore(entityId: string): Promise<void> {
  const pending = pendingLights.get(entityId);
  if (!pending) {
    return;
  }
  stopTimer(pending);
  pendingLights.delete(entityId);
  const failed = await runEffects(pending.hass, pending.back, pending.variables);
  if (failed.length > 0) {
    console.warn('[advent-calendar-card] Lampe nicht zurückgestellt:', failed);
    // Verbindung weg? Dann beim Zurückkehren in die App noch einmal versuchen.
    if (!pendingLights.has(entityId)) {
      pendingLights.set(entityId, pending);
    }
  }
}

function restoreAll(): void {
  for (const entityId of [...pendingLights.keys()]) {
    void restore(entityId);
  }
}

function onVisibilityChange(): void {
  if (document.visibilityState === 'hidden') {
    restoreAll();
    return;
  }
  for (const [entityId, pending] of [...pendingLights]) {
    if (!pending.starting && pending.timer === undefined) {
      void restore(entityId);
    }
  }
}

/** Schaltet die Lampe mit `turnOn` ein und stellt sie nach `delayMs` mit `back` zurück. Liefert Fehler. */
export async function runWithLightRestore(
  hass: HomeAssistant,
  entityId: string,
  back: EffectCall,
  variables: EffectVariables,
  delayMs: number,
  turnOn: () => Promise<string[]>,
): Promise<string[]> {
  // Mehrfaches Anmelden derselben Funktion zählt nur einmal.
  document.addEventListener('visibilitychange', onVisibilityChange);
  window.addEventListener('pagehide', restoreAll);

  // Läuft schon eine Rückstellung, bleibt der Zustand vor dem ersten Türchen maßgeblich.
  const earlier = pendingLights.get(entityId);
  const pending: PendingLight = earlier ?? { hass, back, variables, starting: true };
  pendingLights.set(entityId, pending);

  const errors = await turnOn();
  pending.starting = false;
  if (errors.length > 0) {
    if (!earlier && pendingLights.get(entityId) === pending) {
      pendingLights.delete(entityId);
    }
    return errors;
  }
  stopTimer(pending);
  pendingLights.set(entityId, pending);
  if (document.visibilityState === 'hidden') {
    // Schon während des Einschaltens weggelegt: jetzt noch einmal, damit „zurück“ sicher zuletzt kommt.
    void restore(entityId);
  } else {
    pending.timer = setTimeout(() => void restore(entityId), delayMs);
  }
  return errors;
}

/** Nur für Tests. */
export function clearPendingLights(): void {
  pendingLights.forEach(stopTimer);
  pendingLights.clear();
}
