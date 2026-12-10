import { LitElement, css, html, nothing, type PropertyValues } from 'lit';
import { property, state } from 'lit/decorators.js';
import type { CalendarDate } from './date-logic';
import type { HomeAssistant } from './types';

/** Umfrage, wie es nach der Community-Edition weitergeht. Nur ein Link – die Karte lädt davon nichts. */
export const SURVEY = {
  url: 'https://github.com/jenser1/ha-advent-calendar-card/discussions/1',
  year: 2026,
  month: 12,
  firstDay: 10,
  lastDay: 24,
};

/** Gemerkt pro Benutzer: Wer den Hinweis schließt, sieht ihn auf keinem Gerät mehr. */
export const SURVEY_KEY = 'advent_calendar_2026_survey';

export function isSurveyOpen(today: CalendarDate): boolean {
  return (
    today.year === SURVEY.year &&
    today.month === SURVEY.month &&
    today.day >= SURVEY.firstDay &&
    today.day <= SURVEY.lastDay
  );
}

/** Kleine Zeile unter dem Kalender mit Link zur Umfrage und Knopf zum Schließen. */
export class AdventCalendarSurvey extends LitElement {
  @property({ attribute: false }) hass?: HomeAssistant;
  /** Erst zeigen, wenn feststeht, dass der Hinweis nicht geschlossen wurde. */
  @state() private visible = false;
  private userId?: string;

  protected willUpdate(changed: PropertyValues<this>): void {
    const userId = this.hass?.user?.id;
    if (changed.has('hass') && userId !== this.userId) {
      this.userId = userId;
      this.visible = false;
      if (userId) {
        void this.load(this.hass!, userId);
      }
    }
  }

  private async load(hass: HomeAssistant, userId: string): Promise<void> {
    try {
      const result = await hass.callWS<{ value: unknown } | null>({
        type: 'frontend/get_user_data',
        key: SURVEY_KEY,
      });
      if (userId === this.userId) {
        this.visible = !result?.value;
      }
    } catch (err) {
      console.warn('[advent-calendar-card] Umfrage-Hinweis nicht geladen:', err);
    }
  }

  private async dismiss(): Promise<void> {
    this.visible = false;
    try {
      await this.hass?.callWS({
        type: 'frontend/set_user_data',
        key: SURVEY_KEY,
        value: { dismissed: new Date().toISOString() },
      });
    } catch (err) {
      console.warn('[advent-calendar-card] Umfrage-Hinweis nicht gemerkt:', err);
    }
  }

  render() {
    if (!this.visible) {
      return nothing;
    }
    return html`
      <div class="survey">
        <span>
          🗳️ Wie soll es ${SURVEY.year + 1} weitergehen?
          <a href=${SURVEY.url} target="_blank" rel="noopener noreferrer">Zur Umfrage</a>
          <small>(GitHub, bis ${SURVEY.lastDay}.${SURVEY.month}.)</small>
        </span>
        <button aria-label="Hinweis schließen" title="Hinweis schließen" @click=${this.dismiss}>✕</button>
      </div>
    `;
  }

  static styles = css`
    .survey {
      display: flex;
      align-items: center;
      gap: 8px;
      margin: 0 16px 16px;
      padding: 4px 4px 4px 12px;
      border: 1px solid var(--advent-door-border, var(--divider-color, rgba(0, 0, 0, 0.12)));
      border-radius: 8px;
      font-size: 0.9em;
      color: var(--advent-text, var(--primary-text-color));
    }

    span {
      flex: 1;
      min-width: 0;
    }

    a {
      color: inherit;
      font-weight: 600;
      white-space: nowrap;
    }

    small {
      color: var(--advent-muted, var(--secondary-text-color));
      white-space: nowrap;
    }

    button {
      flex: none;
      width: 40px;
      height: 40px;
      border: 0;
      border-radius: 50%;
      background: none;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }
  `;
}

if (!customElements.get('advent-calendar-survey')) {
  customElements.define('advent-calendar-survey', AdventCalendarSurvey);
}

declare global {
  interface HTMLElementTagNameMap {
    'advent-calendar-survey': AdventCalendarSurvey;
  }
}
