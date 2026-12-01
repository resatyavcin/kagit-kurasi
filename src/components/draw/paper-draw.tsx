"use client";

import { Origami, Plus, RotateCcw, Shuffle, Undo2, X } from "lucide-react";
import {
  useEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  drawReducer,
  initialDrawState,
  randomPaperIndex,
  type Paper,
} from "@/lib/paper-draw";
import {
  FOLDED_SIZE,
  MOTION,
  shufflePapers,
  type Flight,
  type ShufflePlan,
} from "@/lib/paper-motion";
import { FoldingPaper } from "./folding-paper";
import styles from "./paper-draw.module.css";

type PaperStyle = CSSProperties & Record<`--${string}`, string | number>;

const MAX_LENGTH = 180;
export function PaperDraw() {
  const [{ papers, draft, phase, active }, dispatch] = useReducer(
    drawReducer,
    initialDrawState,
  );
  const [flight, setFlight] = useState<Flight>({
    x: 0,
    y: 0,
    scale: 1,
    angle: 0,
  });
  const [shufflePlan, setShufflePlan] = useState<ShufflePlan>({});
  const [reducedMotion, setReducedMotion] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const pileRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLParagraphElement>(null);
  const resetRef = useRef<HTMLDialogElement>(null);
  const busy = phase !== "writing" && phase !== "result";

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (phase === "writing") {
      if (window.matchMedia("(pointer: fine)").matches)
        inputRef.current?.focus({ preventScroll: true });
      return;
    }
    if (phase === "result") {
      resultRef.current?.focus({ preventScroll: true });
      return;
    }
    if (!active) return;
    const timeout = window.setTimeout(
      () => {
        if (phase === "folding") {
          setAnnouncement("Kâğıt katlandı ve havuza eklendi.");
        } else if (phase === "unfolding") {
          setAnnouncement(`Çekilen kâğıt: ${active.text}`);
        }
        dispatch({
          type: "advance",
          placements: Object.values(shufflePlan).map(({ end }) => end),
        });
      },
      reducedMotion ? 80 : MOTION[phase],
    );
    return () => window.clearTimeout(timeout);
  }, [phase, active, reducedMotion, shufflePlan]);

  function measureFlight(paper: Paper): Flight {
    const sheet = sheetRef.current?.getBoundingClientRect();
    const pile = pileRef.current?.getBoundingClientRect();
    if (!sheet || !pile) return { x: 0, y: 0, scale: 1, angle: 0 };
    return {
      x: pile.left + pile.width / 2 + paper.x - (sheet.left + sheet.width / 2),
      y: pile.top + pile.height / 2 + paper.y - (sheet.top + sheet.height / 2),
      scale: (FOLDED_SIZE * 2) / sheet.width,
      angle: paper.angle,
    };
  }

  function addPaper(event?: FormEvent) {
    event?.preventDefault();
    const text = draft.trim();
    if (!text || phase !== "writing") return;
    const paper: Paper = {
      id: crypto.randomUUID(),
      text,
      x: Math.random() * 190 - 95,
      y: Math.random() * 48 - 24,
      angle: Math.random() * 70 - 35,
    };
    setFlight(measureFlight(paper));
    dispatch({ type: "fold", paper });
    setAnnouncement("Kâğıt iki kez katlanıyor.");
    inputRef.current?.blur();
  }

  function drawPaper() {
    if (!papers.length || busy) return;
    const selected = papers[randomPaperIndex(papers.length)];
    const plan = shufflePapers(papers);
    setShufflePlan(plan);
    const end = plan[selected.id].end;
    const sheetWidth = sheetRef.current?.getBoundingClientRect().width;
    // The draw pile sits at the sheet's center while shuffling and opening.
    setFlight({
      x: end.x,
      y: end.y,
      scale: sheetWidth ? (FOLDED_SIZE * 2) / sheetWidth : 1,
      angle: end.angle,
    });
    dispatch({ type: "draw", id: selected.id });
    setAnnouncement("Kâğıtlar karışıyor. Bir kâğıt seçiliyor.");
    inputRef.current?.blur();
  }

  function continueWriting(returnPaper = false) {
    dispatch({ type: "continue", returnPaper });
    setAnnouncement(
      returnPaper
        ? "Seçilen kâğıt havuza geri konuldu."
        : "Yeni bir kâğıt yazabilirsiniz.",
    );
  }

  function reset() {
    dispatch({ type: "reset" });
    setShufflePlan({});
    setAnnouncement("Tüm kâğıtlar temizlendi. Yeni bir kura hazır.");
    resetRef.current?.close();
  }

  const heading =
    phase === "result"
      ? "Şansına bu çıktı."
      : phase === "shuffling" || phase === "unfolding"
        ? "Bakalım ne çıkacak?"
        : "Aklından geçeni yaz.";
  const helper =
    phase === "result"
      ? "Bir kâğıt, bir ihtimal. Karar senin."
      : phase === "shuffling" || phase === "unfolding"
        ? "Biraz karışsın. Biraz da şans konuşsun."
        : "Bir isim, bir fikir, bir seçenek. Gerisini şansa bırak.";

  return (
    <main
      className={styles.screen}
      style={
        {
          "--mix-duration": `${MOTION.shuffling}ms`,
          "--folded-size": `${FOLDED_SIZE}px`,
        } as PaperStyle
      }
      data-phase={phase}
      data-reduced-motion={reducedMotion}
    >
      <header className={styles.header}>
        <div className={styles.brand}>
          <Origami size={23} strokeWidth={1.6} aria-hidden />
          <span>kâğıt kura</span>
        </div>
        <button
          type="button"
          className={styles.resetButton}
          disabled={busy || (!papers.length && !active && !draft)}
          onClick={() => resetRef.current?.showModal()}
        >
          <RotateCcw size={16} aria-hidden />
          <span>Sıfırla</span>
        </button>
      </header>

      <section className={styles.workspace} aria-labelledby="draw-heading">
        <div className={styles.intro}>
          <span className={styles.eyebrow}>KÜÇÜK BİR ŞANS MESELESİ</span>
          <h1 id="draw-heading">{heading}</h1>
          <p>{helper}</p>
          <div className={styles.paperCount}>
            <span>{papers.length}</span>{" "}
            {papers.length ? "kâğıt şansını bekliyor" : "henüz kâğıt yok"}
          </div>
        </div>

        <div className={styles.paperArea}>
          <div ref={sheetRef} className={styles.sheetAnchor}>
            {phase === "writing" && (
              <form className={styles.editor} onSubmit={addPaper}>
                <label className="sr-only" htmlFor="paper-text">
                  Kâğıda yazılacak metin
                </label>
                <textarea
                  ref={inputRef}
                  id="paper-text"
                  value={draft}
                  maxLength={MAX_LENGTH}
                  rows={3}
                  placeholder="Bir şey yaz…"
                  aria-describedby="paper-help"
                  enterKeyHint="done"
                  className={draft.length > 80 ? styles.smallerText : undefined}
                  onChange={(event) =>
                    dispatch({ type: "edit", text: event.target.value })
                  }
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.shiftKey &&
                      !event.nativeEvent.isComposing &&
                      event.nativeEvent.keyCode !== 229
                    ) {
                      event.preventDefault();
                      addPaper();
                    }
                  }}
                />
                <div className={styles.paperFooter}>
                  <span>
                    {draft.length} / {MAX_LENGTH}
                  </span>
                  <button type="submit" disabled={!draft.trim()}>
                    <span>Katla ve bırak</span>
                    <kbd>Enter</kbd>
                  </button>
                </div>
              </form>
            )}
            {(phase === "folding" || phase === "unfolding") && active && (
              <FoldingPaper
                opening={phase === "unfolding"}
                flight={flight}
                reducedMotion={reducedMotion}
              />
            )}
            {phase === "shuffling" && (
              <div className={styles.waitingMark} aria-hidden>
                <span>Şans iş başında.</span>
              </div>
            )}
            {phase === "result" && active && (
              <div className={styles.resultPaper}>
                <span className={styles.resultLabel}>ÇEKİLEN KÂĞIT</span>
                <p
                  ref={resultRef}
                  tabIndex={-1}
                  className={
                    active.text.length > 80 ? styles.smallerText : undefined
                  }
                >
                  {active.text}
                </p>
                <span className={styles.resultFootnote}>
                  Bu kâğıt havuzdan ayrıldı.
                </span>
              </div>
            )}
          </div>
          <div className={styles.underPaper} id="paper-help">
            {phase === "writing" ? (
              <>
                <kbd>Enter</kbd> ile katla <span>·</span>{" "}
                <kbd>Shift + Enter</kbd> ile alt satır
              </>
            ) : phase === "folding" ? (
              "İki kat, sonra şansa emanet."
            ) : phase === "result" ? (
              <div className={styles.resultActions}>
                <button type="button" onClick={() => continueWriting(true)}>
                  <Undo2 size={16} aria-hidden />
                  Havuza geri koy
                </button>
                <button type="button" onClick={() => continueWriting()}>
                  <Plus size={16} aria-hidden />
                  Yazmaya devam et
                </button>
              </div>
            ) : (
              "Kâğıtların arasından biri geliyor…"
            )}
          </div>

          <div className={styles.pileSection}>
            <div className={styles.pileSlot}>
              <div
                ref={pileRef}
                className={`${styles.pile} ${phase === "shuffling" ? styles.shuffling : ""}`}
                aria-hidden="true"
              >
                {papers.length === 0 &&
                  (phase === "writing" || phase === "result") && (
                    <span className={styles.emptyPile}>
                      <Origami size={25} strokeWidth={1.3} />
                      <span>Kâğıtlar burada birikecek</span>
                    </span>
                  )}
                {papers.map((paper) => (
                  <div
                    key={paper.id}
                    className={styles.piledPaper}
                    style={
                      {
                        zIndex: shufflePlan[paper.id]
                          ? 10 - shufflePlan[paper.id].layer
                          : papers.length + 1,
                        "--paper-x": `${paper.x}px`,
                        "--paper-y": `${paper.y}px`,
                        "--paper-angle": `${paper.angle}deg`,
                        ...Object.fromEntries(
                          (shufflePlan[paper.id]?.stops ?? []).flatMap(
                            (stop, index) => [
                              [`--mix-x-${index}`, `${stop.x}px`],
                              [`--mix-y-${index}`, `${stop.y}px`],
                              [`--mix-angle-${index}`, `${stop.angle}deg`],
                            ],
                          ),
                        ),
                        "--end-x": `${shufflePlan[paper.id]?.end.x ?? paper.x}px`,
                        "--end-y": `${shufflePlan[paper.id]?.end.y ?? paper.y}px`,
                        "--end-angle": `${shufflePlan[paper.id]?.end.angle ?? paper.angle}deg`,
                        "--mix-layer": shufflePlan[paper.id]?.layer ?? 1,
                      } as PaperStyle
                    }
                  >
                    <span />
                  </div>
                ))}
              </div>
            </div>
            <div className={styles.drawControls}>
              <button
                type="button"
                className={styles.drawButton}
                onClick={drawPaper}
                disabled={!papers.length || busy}
              >
                <Shuffle size={20} aria-hidden />
                {phase === "shuffling" || phase === "unfolding"
                  ? "Karışıyor…"
                  : "Çek"}
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className={styles.footer}>
        <span>Yaz. Katla. Şansa bırak.</span>
        <span>Her kâğıt eşit bir ihtimal.</span>
      </footer>
      <p
        className="sr-only"
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {announcement}
      </p>

      <dialog
        ref={resetRef}
        className={styles.resetDialog}
        aria-labelledby="reset-title"
      >
        <button
          type="button"
          className={styles.closeDialog}
          aria-label="Vazgeç"
          onClick={() => resetRef.current?.close()}
        >
          <X size={20} />
        </button>
        <Origami size={30} aria-hidden />
        <h2 id="reset-title">Yeni bir kura?</h2>
        <p>Yazdığınız metin ve tüm kâğıtlar silinecek.</p>
        <div>
          <button
            type="button"
            autoFocus
            onClick={() => resetRef.current?.close()}
          >
            Vazgeç
          </button>
          <button type="button" onClick={reset}>
            Sıfırla
          </button>
        </div>
      </dialog>
    </main>
  );
}
