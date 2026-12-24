/**
 * Wählt, mit wie vielen Bildpunkten gezeichnet wird. Ruckelt es, sinkt die Schärfe um eine Stufe.
 * Bleibt es danach genauso langsam, lag es nicht an den Bildpunkten (Bildschirm mit 30 Bildern,
 * anderes Programm, Hintergrund), dann geht es zurück. Läuft es lange flüssig, wird es wieder schärfer.
 */
const SLOW = 0.02;
/** Kostet die feinere Stufe mehr als so viel Bildzeit zusätzlich, lohnt sie sich nicht. */
const WORTH = 1.35;
/** Eine Messung hat 40 Bilder. Ganz langsame Geräte warten nicht so lange, da genügen 1,5 Sekunden. */
const SAMPLE = 40;
const SAMPLE_SECONDS = 1.5;
/** Erst nach so vielen flüssigen Messungen kommt der nächste Versuch nach oben. */
const PATIENCE = 12;

export class Sharpness {
  private level: number;
  private times: number[] = [];
  private total = 0;
  /** Bildzeit vor dem letzten Runterschalten, solange unklar ist, ob es geholfen hat. */
  private before = 0;
  private calm = 0;
  private patience = PATIENCE;
  /** Bildzeit vor dem letzten Schritt nach oben. 0 = kein Versuch offen. */
  private tried = 0;
  /** So viele Messungen lang nicht mehr runterschalten, weil es nichts gebracht hat. */
  private resting = 0;

  /** Stufen von scharf nach grob, in Bildpunkten je CSS-Pixel. */
  constructor(private readonly steps: readonly number[], start = steps[0]) {
    const level = steps.findIndex((step) => step <= start);
    this.level = level < 0 ? steps.length - 1 : level;
  }

  get ratio(): number {
    return this.steps[this.level];
  }

  /** Selbst mit weniger Bildpunkten als der Bildschirm hat läuft es noch nicht flüssig. */
  get strained(): boolean {
    return this.level > 0 && this.ratio < 1;
  }

  /** Neue Kulisse: Alte Messungen sagen über sie nichts aus. */
  restart(): void {
    this.times = [];
    this.total = 0;
    this.before = 0;
    this.resting = 0;
  }

  /** Meldet die Dauer eines Bilds. true, wenn sich `ratio` geändert hat. */
  frame(seconds: number): boolean {
    if (seconds > 0.6) {
      this.times = []; // Pause oder Tab im Hintergrund
      this.total = 0;
      return false;
    }
    this.times.push(seconds);
    this.total += seconds;
    if (this.times.length < SAMPLE && this.total < SAMPLE_SECONDS) return false;
    // Der mittlere Wert, damit einzelne Hänger nicht zählen.
    const middle = this.times.sort((a, b) => a - b)[this.times.length >> 1];
    this.times = [];
    this.total = 0;
    return this.judge(middle);
  }

  private judge(time: number): boolean {
    const { before } = this;
    this.before = 0;
    if (before && time > before * 0.93) {
      this.resting = 30;
      this.level--;
      return true;
    }
    if (this.tried && time > this.tried * WORTH) {
      this.patience = Math.min(200, this.patience * 2);
      this.tried = 0;
      this.calm = 0;
      this.level++;
      return true;
    }
    this.tried = 0;
    if (time > SLOW) {
      this.calm = 0;
      if (this.resting > 0) this.resting--;
      else if (this.level < this.steps.length - 1) {
        this.before = time;
        this.level++;
        return true;
      }
      return false;
    }
    if (this.level === 0 || ++this.calm < this.patience) return false;
    this.calm = 0;
    this.level--;
    this.tried = time;
    return true;
  }
}
