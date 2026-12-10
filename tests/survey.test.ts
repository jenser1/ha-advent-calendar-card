// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SURVEY, SURVEY_KEY } from '../src/survey';
import { mockHass } from './mock-hass';
import { TYPE, renderCard, setNow, settle } from './render-card';
import { change, forms, last, renderEditor } from './render-editor';

vi.mock('../src/edition', () => ({ COMMUNITY_CALENDAR: { year: 2026, doors: {} } }));

afterEach(() => {
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const hint = (card: HTMLElement) =>
  card.shadowRoot!.querySelector('advent-calendar-survey')?.shadowRoot?.querySelector('.survey') ?? null;

describe('Hinweis auf die Umfrage', () => {
  it.each([
    ['2026-12-09T12:00:00Z', false],
    ['2026-12-10T12:00:00Z', true],
    ['2026-12-24T22:00:00Z', true],
    ['2026-12-24T23:30:00Z', false], // in Berlin schon der 25.
    ['2027-12-12T12:00:00Z', false],
  ])('%s: sichtbar = %s', async (now, expected) => {
    setNow(now);
    const card = await renderCard({}, mockHass());
    expect(hint(card) !== null).toBe(expected);
  });

  it('führt zur Umfrage', async () => {
    setNow('2026-12-12T12:00:00Z');
    const link = hint(await renderCard({}, mockHass()))!.querySelector('a')!;
    expect(link.getAttribute('href')).toBe(SURVEY.url);
    expect(link.getAttribute('rel')).toContain('noopener');
  });

  it('bleibt nach dem Schließen weg, nur für diese Person', async () => {
    setNow('2026-12-12T12:00:00Z');
    const hass = mockHass();
    const card = await renderCard({}, hass);
    hint(card)!.querySelector('button')!.click();
    await settle(card);
    expect(hint(card)).toBeNull();
    expect(hass.userData.has(SURVEY_KEY)).toBe(true);
    expect(hint(await renderCard({}, hass))).toBeNull();
    expect(hint(await renderCard({}, mockHass({ userId: 'user-2' })))).not.toBeNull();
  });

  it('lässt sich mit survey: false abschalten', async () => {
    setNow('2026-12-12T12:00:00Z');
    expect(hint(await renderCard({ survey: false }, mockHass()))).toBeNull();
    const card = document.createElement('advent-calendar-card');
    expect(() => card.setConfig({ type: TYPE, survey: 'nein' } as never)).toThrow('„survey“ muss true oder false sein.');
  });

  it('lässt sich im Editor abschalten', async () => {
    const { editor, changes } = await renderEditor({});
    expect(forms(editor)[0].data.survey).toBe(true);
    await change(editor, forms(editor)[0], { survey: false });
    expect(last(changes)).toEqual({ type: TYPE, survey: false });
  });
});
