// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BLINK_MS,
  FLASH_RESTORE_MS,
  restoreLightData,
  MUSIC_START_GRACE_MS,
  MUSIC_START_TIMEOUT_MS,
  clearPendingVolumes,
  restoreVolumes,
  runSimpleEffects,
  validateSimpleEffects,
} from '../src/blocks/simple-effect';
import { clearPendingLights } from '../src/blocks/light-restore';
import type { AdventCalendarCardConfig } from '../src/types';
import { mockHass, type MockHass } from './mock-hass';

afterEach(() => {
  vi.useRealTimers();
  clearPendingVolumes();
  clearPendingLights();
  vi.restoreAllMocks();
});

const VARS = { tag: 3, person: 'Jens' };
const names = (hass: MockHass) => hass.serviceCalls.map((call) => `${call.domain}.${call.service}`);

function home(light: string, player = 'idle', volume = 0.2): MockHass {
  const hass = mockHass({
    services: ['light.turn_on', 'light.turn_off', 'media_player.volume_set', 'media_player.play_media'],
  });
  hass.states = {
    'light.baum': { state: light },
    'media_player.kueche': { state: player, attributes: { volume_level: volume } },
  };
  return hass;
}

function setPlayer(hass: MockHass, state: string, volume: number) {
  hass.states = { ...hass.states, 'media_player.kueche': { state, attributes: { volume_level: volume } } };
}

const FLASH: AdventCalendarCardConfig = { type: 'x', effect_light: { entity_id: 'light.baum' } };
const MUSIC: AdventCalendarCardConfig = {
  type: 'x',
  effect_music: { entity_id: 'media_player.kueche', player: 'media_player', media_id: '/local/a.mp3', volume: 50 },
};

describe('Licht: Zustand nach dem Blinken', () => {
  it('schaltet eine vorher ausgeschaltete Lampe wieder aus', async () => {
    vi.useFakeTimers();
    const hass = home('off');
    await runSimpleEffects(hass, FLASH, VARS);
    expect(names(hass)).toEqual(['light.turn_on']);
    await vi.advanceTimersByTimeAsync(FLASH_RESTORE_MS);
    expect(names(hass)).toEqual(['light.turn_on', 'light.turn_off']);
    expect(hass.serviceCalls[1].target).toEqual({ entity_id: 'light.baum' });
  });

  it('lässt eine eingeschaltete Lampe an', async () => {
    vi.useFakeTimers();
    const hass = home('on');
    await runSimpleEffects(hass, FLASH, VARS);
    await vi.advanceTimersByTimeAsync(FLASH_RESTORE_MS * 2);
    expect(names(hass)).toEqual(['light.turn_on']);
  });

  it('lässt einen Lichteffekt laufen', async () => {
    vi.useFakeTimers();
    const hass = home('off');
    await runSimpleEffects(
      hass,
      { type: 'x', effect_light: { entity_id: 'light.baum', mode: 'effect', effect: 'Rainbow' } },
      VARS,
    );
    await vi.advanceTimersByTimeAsync(FLASH_RESTORE_MS * 2);
    expect(names(hass)).toEqual(['light.turn_on']);
  });
});

describe('Licht ohne eigene Blink-Funktion (z. B. Govee)', () => {
  const GOVEE = {
    supported_features: 4,
    brightness: 206,
    color_mode: 'color_temp',
    color_temp_kelvin: 4333,
    rgb_color: [255, 214, 181],
    effect_list: ['none', 'snow_flake'],
  };

  function govee(state: string, attributes: Record<string, unknown>): MockHass {
    const hass = home(state);
    hass.states = { ...hass.states, 'light.baum': { state, attributes } };
    return hass;
  }

  it('war aus: kurz an, dann wieder aus', async () => {
    vi.useFakeTimers();
    const hass = govee('off', { supported_features: 4 });
    const done = runSimpleEffects(hass, FLASH, VARS);
    await vi.advanceTimersByTimeAsync(BLINK_MS);
    expect(await done).toEqual([]);
    expect(names(hass)).toEqual(['light.turn_on', 'light.turn_off']);
    expect(hass.serviceCalls[0].data).toEqual({});
    // Kein zusätzliches Ausschalten hinterher.
    await vi.advanceTimersByTimeAsync(FLASH_RESTORE_MS * 2);
    expect(names(hass)).toHaveLength(2);
  });

  it('war an: kurz aus, dann mit Helligkeit und Farbe wieder an', async () => {
    vi.useFakeTimers();
    const hass = govee('on', GOVEE);
    const done = runSimpleEffects(hass, FLASH, VARS);
    await vi.advanceTimersByTimeAsync(BLINK_MS);
    await done;
    expect(names(hass)).toEqual(['light.turn_off', 'light.turn_on']);
    expect(hass.serviceCalls[1].data).toEqual({ brightness: 206, color_temp_kelvin: 4333 });
  });

  it('war an mit Effekt: der Effekt kommt zurück', async () => {
    vi.useFakeTimers();
    const hass = govee('on', { ...GOVEE, effect: 'snow_flake' });
    const done = runSimpleEffects(hass, FLASH, VARS);
    await vi.advanceTimersByTimeAsync(BLINK_MS);
    await done;
    expect(hass.serviceCalls[1].data).toEqual({ brightness: 206, effect: 'snow_flake' });
  });

  it('Lampen mit Blink-Funktion blinken selbst', async () => {
    vi.useFakeTimers();
    const hass = govee('on', { ...GOVEE, supported_features: 4 | 8 });
    await runSimpleEffects(hass, FLASH, VARS);
    await vi.advanceTimersByTimeAsync(FLASH_RESTORE_MS * 2);
    expect(names(hass)).toEqual(['light.turn_on']);
    expect(hass.serviceCalls[0].data).toEqual({ flash: 'short' });
  });

  it('restoreLightData ohne Angaben ist leer', () => {
    expect(restoreLightData(undefined)).toEqual({});
    expect(restoreLightData({ color_mode: 'onoff' })).toEqual({});
    expect(restoreLightData({ color_mode: 'hs', hs_color: [10, 20], effect: 'none', effect_list: ['none'] })).toEqual({
      hs_color: [10, 20],
    });
  });
});

describe('Lichteffekt mit Dauer', () => {
  const effect = (duration?: number): AdventCalendarCardConfig => ({
    type: 'x',
    effect_light: { entity_id: 'light.baum', mode: 'effect', effect: 'rainbow', duration },
  });

  it('war aus: nach der Dauer wieder aus', async () => {
    vi.useFakeTimers();
    const hass = home('off');
    await runSimpleEffects(hass, effect(8), VARS);
    await vi.advanceTimersByTimeAsync(7900);
    expect(names(hass)).toEqual(['light.turn_on']);
    await vi.advanceTimersByTimeAsync(200);
    expect(names(hass)).toEqual(['light.turn_on', 'light.turn_off']);
  });

  it('war an: nach der Dauer mit alter Helligkeit und Farbe', async () => {
    vi.useFakeTimers();
    const hass = home('on');
    hass.states = {
      ...hass.states,
      'light.baum': { state: 'on', attributes: { brightness: 120, color_mode: 'rgb', rgb_color: [255, 0, 0] } },
    };
    await runSimpleEffects(hass, effect(5), VARS);
    await vi.advanceTimersByTimeAsync(5000);
    expect(names(hass)).toEqual(['light.turn_on', 'light.turn_on']);
    expect(hass.serviceCalls[1].data).toEqual({ brightness: 120, rgb_color: [255, 0, 0] });
  });

  it('war an, meldet aber noch denselben Effekt (Govee): zurück zur Farbe', async () => {
    vi.useFakeTimers();
    const hass = home('on');
    hass.states = {
      ...hass.states,
      'light.baum': {
        state: 'on',
        attributes: {
          brightness: 216,
          color_mode: 'color_temp',
          color_temp_kelvin: 4333,
          effect: 'rainbow',
          effect_list: ['none', 'rainbow'],
        },
      },
    };
    await runSimpleEffects(hass, effect(10), VARS);
    await vi.advanceTimersByTimeAsync(10_000);
    expect(hass.serviceCalls[1].data).toEqual({ brightness: 216, color_temp_kelvin: 4333 });
  });

  it('ohne Dauer läuft der Effekt weiter', async () => {
    vi.useFakeTimers();
    const hass = home('off');
    await runSimpleEffects(hass, effect(), VARS);
    await vi.advanceTimersByTimeAsync(600_000);
    expect(names(hass)).toEqual(['light.turn_on']);
  });

  it('prüft die Dauer', () => {
    expect(() => validateSimpleEffects({ type: 'x', effect_light: { entity_id: 'light.a', duration: 0 } })).toThrow(
      /1 bis 600/,
    );
    expect(() =>
      validateSimpleEffects({ type: 'x', effect_light: { entity_id: 'light.a', duration: 'lang' as never } }),
    ).toThrow(/Sekunden/);
    expect(() => validateSimpleEffects({ type: 'x', effect_light: { entity_id: 'light.a', duration: 10 } })).not.toThrow();
  });
});

describe('Lichteffekt: App wird vorher geschlossen', () => {
  const EFFECT: AdventCalendarCardConfig = {
    type: 'x',
    effect_light: { entity_id: 'light.baum', mode: 'effect', effect: 'rainbow', duration: 25 },
  };

  function show(state: 'hidden' | 'visible') {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
    document.dispatchEvent(new Event('visibilitychange'));
  }

  it('schaltet die Lampe sofort aus, und nur einmal', async () => {
    vi.useFakeTimers();
    const hass = home('off');
    await runSimpleEffects(hass, EFFECT, VARS);
    await vi.advanceTimersByTimeAsync(3000);
    show('hidden');
    window.dispatchEvent(new Event('pagehide'));
    expect(names(hass)).toEqual(['light.turn_on', 'light.turn_off']);
    show('visible');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(names(hass)).toHaveLength(2);
  });

  it('gilt auch nach dem Blinken', async () => {
    vi.useFakeTimers();
    const hass = home('off');
    await runSimpleEffects(hass, FLASH, VARS);
    show('hidden');
    expect(names(hass)).toEqual(['light.turn_on', 'light.turn_off']);
  });

  it('schaltet auch aus, wenn das Einschalten noch läuft', async () => {
    vi.useFakeTimers();
    const hass = home('off');
    const call = hass.callService;
    let confirm = () => {};
    hass.callService = async (domain, service, ...rest) => {
      await call(domain, service, ...rest);
      if (service === 'turn_on') {
        await new Promise<void>((resolve) => (confirm = resolve));
      }
    };
    const done = runSimpleEffects(hass, EFFECT, VARS);
    await vi.advanceTimersByTimeAsync(0);
    show('hidden');
    expect(names(hass)).toEqual(['light.turn_on', 'light.turn_off']);
    confirm();
    await done;
    expect(names(hass)).toEqual(['light.turn_on', 'light.turn_off', 'light.turn_off']);
  });

  it('versucht es beim Zurückkehren noch einmal, wenn die Verbindung weg war', async () => {
    vi.useFakeTimers();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const hass = home('off');
    await runSimpleEffects(hass, EFFECT, VARS);
    hass.failService = 'light.turn_off';
    show('hidden');
    await vi.advanceTimersByTimeAsync(0);
    hass.failService = undefined;
    show('visible');
    await vi.advanceTimersByTimeAsync(60_000);
    expect(names(hass)).toEqual(['light.turn_on', 'light.turn_off', 'light.turn_off']);
  });

  it('schaltet nichts, wenn der Effekt gar nicht anging', async () => {
    vi.useFakeTimers();
    const hass = home('off');
    hass.failService = 'light.turn_on';
    expect(await runSimpleEffects(hass, EFFECT, VARS)).toHaveLength(1);
    show('hidden');
    expect(names(hass)).toEqual(['light.turn_on']);
  });

  const running = (secondsAgo: number) => ({
    'light.baum': {
      state: 'on',
      attributes: { effect: 'rainbow', brightness: 200 },
      last_changed: new Date(Date.now() - secondsAgo * 1000).toISOString(),
    },
  });

  it('zweites Türchen während des Effekts: am Ende aus, wie vor dem ersten', async () => {
    vi.useFakeTimers();
    const hass = home('off');
    await runSimpleEffects(hass, EFFECT, VARS);
    await vi.advanceTimersByTimeAsync(10_000);
    hass.states = running(60);
    await runSimpleEffects(hass, EFFECT, VARS);
    await vi.advanceTimersByTimeAsync(24_000);
    expect(names(hass)).toEqual(['light.turn_on', 'light.turn_on']);
    await vi.advanceTimersByTimeAsync(2000);
    expect(names(hass)).toEqual(['light.turn_on', 'light.turn_on', 'light.turn_off']);
  });

  it.each([
    [10, 'light.turn_off'],
    [600, 'light.turn_on'],
  ])('Effekt läuft seit %i s auf einem anderen Gerät: danach %s', async (seconds, expected) => {
    vi.useFakeTimers();
    const hass = home('on');
    hass.states = running(seconds);
    await runSimpleEffects(hass, EFFECT, VARS);
    await vi.advanceTimersByTimeAsync(25_000);
    expect(names(hass)).toEqual(['light.turn_on', expected]);
  });
});

describe('Musik: Lautstärke danach zurück', () => {
  it('stellt die alte Lautstärke zurück, wenn die Musik zu Ende ist', async () => {
    const hass = home('on');
    await runSimpleEffects(hass, MUSIC, VARS);
    const start = Date.now();
    setPlayer(hass, 'playing', 0.5);
    restoreVolumes(hass, start + 1000);
    setPlayer(hass, 'idle', 0.5);
    restoreVolumes(hass, start + MUSIC_START_GRACE_MS + 5000);
    const last = hass.serviceCalls[hass.serviceCalls.length - 1];
    expect(`${last.domain}.${last.service}`).toBe('media_player.volume_set');
    expect(last.data).toEqual({ volume_level: 0.2 });
    // Nur einmal.
    restoreVolumes(hass, start + MUSIC_START_GRACE_MS + 9000);
    expect(names(hass).filter((name) => name === 'media_player.volume_set')).toHaveLength(2);
  });

  it('wartet beim Anlaufen (kurzer Stopp beim Titelwechsel)', async () => {
    const hass = home('on', 'playing');
    await runSimpleEffects(hass, MUSIC, VARS);
    const start = Date.now();
    setPlayer(hass, 'idle', 0.5);
    restoreVolumes(hass, start + 2000);
    expect(names(hass).filter((name) => name === 'media_player.volume_set')).toHaveLength(1);
  });

  it('stellt zurück, wenn die Musik gar nicht startet', async () => {
    const hass = home('on');
    await runSimpleEffects(hass, MUSIC, VARS);
    const start = Date.now();
    setPlayer(hass, 'idle', 0.5);
    restoreVolumes(hass, start + MUSIC_START_GRACE_MS + 1000);
    expect(names(hass).filter((name) => name === 'media_player.volume_set')).toHaveLength(1);
    restoreVolumes(hass, start + MUSIC_START_TIMEOUT_MS + 1000);
    expect(hass.serviceCalls[hass.serviceCalls.length - 1].data).toEqual({ volume_level: 0.2 });
  });

  it('stellt auch zurück, wenn das Gerät die Lautstärke in Stufen setzt (35 % → 37 %)', async () => {
    const hass = home('on', 'playing', 0.13);
    const config: AdventCalendarCardConfig = {
      type: 'x',
      effect_music: { entity_id: 'media_player.kueche', player: 'media_player', media_id: '/local/a.mp3', volume: 35 },
    };
    await runSimpleEffects(hass, config, VARS);
    const start = Date.now();
    setPlayer(hass, 'playing', 0.37);
    restoreVolumes(hass, start + 1000);
    setPlayer(hass, 'paused', 0.37);
    restoreVolumes(hass, start + MUSIC_START_GRACE_MS + 3000);
    expect(hass.serviceCalls[hass.serviceCalls.length - 1].data).toEqual({ volume_level: 0.13 });
  });

  it('nimmt den vom Gerät gemeldeten Wert als Maßstab (35 % → 30 %)', async () => {
    const hass = home('on', 'paused', 0.23);
    const config: AdventCalendarCardConfig = {
      type: 'x',
      effect_music: { entity_id: 'media_player.kueche', player: 'media_player', media_id: '/local/a.mp3', volume: 35 },
    };
    await runSimpleEffects(hass, config, VARS);
    const start = Date.now();
    setPlayer(hass, 'playing', 0.3);
    restoreVolumes(hass, start + 1000);
    setPlayer(hass, 'paused', 0.3);
    restoreVolumes(hass, start + MUSIC_START_GRACE_MS + 3000);
    expect(hass.serviceCalls[hass.serviceCalls.length - 1].data).toEqual({ volume_level: 0.23 });
  });

  it('lässt auch eine leicht nachgeregelte Lautstärke in Ruhe', async () => {
    const hass = home('on', 'paused', 0.23);
    const config: AdventCalendarCardConfig = {
      type: 'x',
      effect_music: { entity_id: 'media_player.kueche', player: 'media_player', media_id: '/local/a.mp3', volume: 35 },
    };
    await runSimpleEffects(hass, config, VARS);
    const start = Date.now();
    setPlayer(hass, 'playing', 0.3);
    restoreVolumes(hass, start + 1000);
    setPlayer(hass, 'playing', 0.33);
    restoreVolumes(hass, start + MUSIC_START_GRACE_MS + 2000);
    setPlayer(hass, 'paused', 0.33);
    restoreVolumes(hass, start + MUSIC_START_GRACE_MS + 3000);
    expect(names(hass).filter((name) => name === 'media_player.volume_set')).toHaveLength(1);
  });

  it('folgt beim Anlaufen den Zwischenwerten des Geräts (25 % → 8 % → 27 %)', async () => {
    const hass = home('on', 'idle', 0.2);
    const config: AdventCalendarCardConfig = {
      type: 'x',
      effect_music: { entity_id: 'media_player.kueche', player: 'media_player', media_id: '/local/a.mp3', volume: 35 },
    };
    await runSimpleEffects(hass, config, VARS);
    const start = Date.now();
    for (const [volume, at] of [
      [0.25, 100],
      [0.08, 500],
      [0.27, 5000],
    ]) {
      setPlayer(hass, 'playing', volume);
      restoreVolumes(hass, start + at);
    }
    setPlayer(hass, 'idle', 0.27);
    restoreVolumes(hass, start + 25_000);
    expect(hass.serviceCalls[hass.serviceCalls.length - 1].data).toEqual({ volume_level: 0.2 });
  });

  it('stellt auch zurück, wenn der Player nie eine neue Lautstärke meldet', async () => {
    const hass = home('on');
    await runSimpleEffects(hass, MUSIC, VARS);
    const start = Date.now();
    setPlayer(hass, 'playing', 0.2);
    restoreVolumes(hass, start + 1000);
    setPlayer(hass, 'idle', 0.2);
    restoreVolumes(hass, start + MUSIC_START_GRACE_MS + 3000);
    expect(names(hass).filter((name) => name === 'media_player.volume_set')).toHaveLength(2);
    expect(hass.serviceCalls[hass.serviceCalls.length - 1].data).toEqual({ volume_level: 0.2 });
  });

  it('stellt zurück, wenn der Player zu früh wieder den alten Wert meldet (20 → 10 → 20 %)', async () => {
    // Echter Fall: Music Assistant meldet 20 %, die Soundbar selbst steht noch auf 10 %.
    const hass = home('on', 'playing', 0.2);
    const config: AdventCalendarCardConfig = {
      type: 'x',
      effect_music: { entity_id: 'media_player.kueche', player: 'media_player', media_id: '/local/a.mp3', volume: 10 },
    };
    await runSimpleEffects(hass, config, VARS);
    const start = Date.now();
    setPlayer(hass, 'playing', 0.1);
    restoreVolumes(hass, start + 100);
    setPlayer(hass, 'playing', 0.2);
    restoreVolumes(hass, start + 700);
    setPlayer(hass, 'paused', 0.2);
    restoreVolumes(hass, start + MUSIC_START_GRACE_MS + 3000);
    expect(names(hass).filter((name) => name === 'media_player.volume_set')).toHaveLength(2);
    expect(hass.serviceCalls[hass.serviceCalls.length - 1].data).toEqual({ volume_level: 0.2 });
  });

  it('lässt eine selbst geänderte Lautstärke in Ruhe', async () => {
    const hass = home('on');
    await runSimpleEffects(hass, MUSIC, VARS);
    const start = Date.now();
    setPlayer(hass, 'playing', 0.5);
    restoreVolumes(hass, start + 1000);
    setPlayer(hass, 'idle', 0.8);
    restoreVolumes(hass, start + MUSIC_START_GRACE_MS + 5000);
    expect(names(hass).filter((name) => name === 'media_player.volume_set')).toHaveLength(1);
  });

  it('merkt sich nichts ohne eingestellte Lautstärke', async () => {
    const hass = home('on');
    const config: AdventCalendarCardConfig = {
      type: 'x',
      effect_music: { entity_id: 'media_player.kueche', player: 'media_player', media_id: '/local/a.mp3' },
    };
    await runSimpleEffects(hass, config, VARS);
    setPlayer(hass, 'idle', 0.2);
    restoreVolumes(hass, Date.now() + MUSIC_START_TIMEOUT_MS + 1000);
    expect(names(hass)).toEqual(['media_player.play_media']);
  });
});
