import { lazy, Suspense, useEffect, useState } from "react";
import { isValidHandshakeUrl, isValidLinkedInUrl, type DailyFact, type OceanContent, type OceanZone, type QuizQuestion, type Source } from "../content";

const OceanScene = lazy(() => import("../OceanScene"));

type CitationProps = { sourceIds: string[]; sources: Source[] };

function CitationLinks({ sourceIds, sources }: CitationProps) {
  const matches = sourceIds.map((id) => sources.find((source) => source.id === id)).filter((source): source is Source => Boolean(source));
  if (!matches.length) return null;
  return <span className="citations" aria-label="Sources">{matches.map((source) => <a key={source.id} href={source.url} target="_blank" rel="noreferrer">{source.publisher} ↗</a>)}</span>;
}

export function SiteHeader() {
  return (
    <header className="site-header">
      <a className="wordmark" href="#top" aria-label="Abyssal Atlas home"><img src="/ocean-mark.svg" alt="" width="34" height="34" /><span>ABYSSAL <i>ATLAS</i></span></a>
      <nav className="header-nav" aria-label="Main navigation"><a href="#descent">The descent</a><a href="#quiz">Quick quiz</a><a className="header-link" href="#sources">Field notes ↗</a></nav>
    </header>
  );
}

export function OceanHero({ zones }: { zones: OceanZone[] }) {
  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="hero-art" aria-hidden="true" />
      <div className="hero-grid">
        <div className="hero-copy">
          <p className="eyebrow"><span className="eyebrow-dot" /> AN EXPEDITION BELOW THE LIGHT</p>
          <h1 id="hero-title">The deep ocean,<br /><em>revealed.</em></h1>
          <p className="hero-intro">Descend through five worlds beneath the waves—from the last usable sunlight to the quiet, living trenches.</p>
          <div className="hero-actions"><a className="button button-primary" href="#descent">Begin the descent <span aria-hidden="true">↓</span></a><a className="button button-quiet" href="#daily-fact">Discover today’s fact ↗</a></div>
          <div className="hero-stats" aria-label="Inside this field guide"><span><strong>{String(zones.length).padStart(2, "0")}</strong> depth zones</span><i /><span><strong>05</strong> questions</span><i /><span><strong>01</strong> new fact daily</span></div>
          <p className="hero-note">A visual field guide—not a scale model or complete survey of ocean life.</p>
        </div>
        <div className="hero-visual">
          <div className="hero-coordinate"><span>DESCENT / 0—11,000 M</span><span>01—05</span></div>
          <Suspense fallback={<div className="scene-loading" aria-hidden="true" />}><OceanScene activeIndex={0} className="hero-ocean" /></Suspense>
          <div className="hero-visual-label"><span>THE WATER COLUMN</span><i /> LIGHT FALLS AWAY</div>
        </div>
      </div>
      <a className="scroll-cue" href="#descent"><span /> Scroll to descend</a>
    </section>
  );
}

export function OceanTour({ zones, sources }: { zones: OceanZone[]; sources: Source[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  useEffect(() => {
    const chapters = zones.map((zone) => document.getElementById(`chapter-${zone.id}`)).filter((element): element is HTMLElement => Boolean(element));
    if (!chapters.length) return;
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      const index = chapters.indexOf(visible.target as HTMLElement);
      if (index >= 0) setActiveIndex(index);
    }, { rootMargin: "-38% 0px -38% 0px", threshold: [0, 0.2, 0.5] });
    chapters.forEach((chapter) => observer.observe(chapter));
    return () => observer.disconnect();
  }, [zones]);

  const active = zones[activeIndex] ?? zones[0];
  if (!active) return null;
  return (
    <section className="tour-section" id="descent" aria-labelledby="tour-title">
      <div className="section-kicker"><span>FIELD LOG / 01</span><span>SELECT A DEPTH</span></div>
      <div className="tour-heading-row"><div><p className="eyebrow">Five layers, one connected ocean</p><h2 id="tour-title">Follow the<br /><em>falling light.</em></h2></div><p className="tour-lede">Depth changes the conditions of life, but the ocean is connected by moving water, falling material, and living systems.</p></div>
      <div className="tour-layout">
        <div className="tour-stage">
          <div className="stage-frame">
            <div className="stage-topline"><span>LIVE DEPTH MODEL · ILLUSTRATIVE</span><span>{String(activeIndex + 1).padStart(2, "0")} / {String(zones.length).padStart(2, "0")}</span></div>
            <Suspense fallback={<div className="scene-loading" aria-hidden="true" />}><OceanScene activeIndex={activeIndex} tour className="tour-ocean" /></Suspense>
            <div className="stage-region"><span className="stage-pulse" />{active.name}<b>{active.depthRange}</b></div>
            <div className="stage-coordinates"><span>DEPTH / {String(activeIndex + 1).padStart(2, "0")}</span><span>NOT TO SCALE</span></div>
          </div>
          <nav className="zone-selector" aria-label="Choose an ocean depth zone">{zones.map((zone, index) => <a key={zone.id} href={`#chapter-${zone.id}`} className={index === activeIndex ? "zone-active" : ""} aria-current={index === activeIndex ? "step" : undefined}><span>{String(index + 1).padStart(2, "0")}</span>{zone.name}</a>)}</nav>
        </div>
        <div className="chapter-list">{zones.map((zone, index) => <article className={`chapter ${index === activeIndex ? "chapter-active" : ""}`} id={`chapter-${zone.id}`} key={zone.id}><div className="chapter-meta"><span>DEPTH / {String(index + 1).padStart(2, "0")}</span><span>{zone.depthRange}</span></div><h3>{zone.name}</h3><p className="chapter-descriptor">{zone.descriptor}</p><p className="chapter-copy">{zone.explanation}</p><CitationLinks sourceIds={zone.sourceIds} sources={sources} /></article>)}</div>
      </div>
      <p className="tour-disclaimer">Depth bands and scene landmarks are illustrative. Boundaries vary across references and the ocean is a connected environment.</p>
    </section>
  );
}

export function DailyFact({ fact, sources, dayKey }: { fact: DailyFact; sources: Source[]; dayKey: string }) {
  return <section className="fact-section" id="daily-fact" aria-labelledby="fact-title"><div className="fact-orbit" aria-hidden="true"><span /><span /><span /></div><div className="fact-content"><div className="section-kicker"><span>ROTATING FIELD NOTE</span><span>{dayKey.replaceAll("-", " / ")}</span></div><p className="eyebrow">One new detail, every day</p><h2 id="fact-title">Fact of<br /><em>the day.</em></h2><p className="fact-copy">{fact.text}</p><CitationLinks sourceIds={fact.sourceIds} sources={sources} /></div><div className="fact-stamp"><span>FIELD NOTE</span><strong>24</strong><span>HOUR<br />ROTATION</span></div></section>;
}

export function OceanQuiz({ questions, sources }: { questions: QuizQuestion[]; sources: Source[] }) {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const complete = questionIndex >= questions.length;
  const question = questions[questionIndex];
  const correct = selected !== null && selected === question?.answerIndex;
  const choose = (index: number) => { if (selected !== null || !question) return; setSelected(index); if (index === question.answerIndex) setScore((value) => value + 1); };
  const next = () => { setQuestionIndex((value) => value + 1); setSelected(null); };
  const restart = () => { setQuestionIndex(0); setSelected(null); setScore(0); };

  return <section className="quiz-section" id="quiz" aria-labelledby="quiz-title"><div className="quiz-intro"><div className="section-kicker"><span>CHECK YOUR BEARINGS</span><span>05 QUESTIONS</span></div><p className="eyebrow">A moment to recall</p><h2 id="quiz-title">What did the<br /><em>deep reveal?</em></h2><p>Five quick questions about light, life, and the forces that shape the deep.</p><div className="quiz-progress-label"><span>{complete ? "COMPLETE" : `QUESTION ${String(questionIndex + 1).padStart(2, "0")} / ${String(questions.length).padStart(2, "0")}`}</span><span>{complete ? `${score} / ${questions.length} correct` : `${score} correct so far`}</span></div><div className="quiz-progress" role="progressbar" aria-label="Quiz progress" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={complete ? questions.length : questionIndex}><span style={{ width: `${(complete ? questions.length : questionIndex) / Math.max(questions.length, 1) * 100}%` }} /></div></div><div className="quiz-card" aria-live="polite">{complete ? <div className="quiz-result"><span className="result-orbit" aria-hidden="true">✳</span><p className="eyebrow">DESCENT COMPLETE</p><h3>{score === questions.length ? "A remarkable read." : "Curiosity takes you deeper."}</h3><p>You answered <strong>{score} of {questions.length}</strong> correctly. The deep ocean still holds many questions worth exploring.</p><button className="button button-primary" type="button" onClick={restart}>Try again ↻</button></div> : question ? <><p className="quiz-card-label"><span>Q{String(questionIndex + 1).padStart(2, "0")}</span><span>CHOOSE ONE</span></p><h3>{question.prompt}</h3><div className="answer-list" role="group" aria-label="Answer choices">{question.options.map((option, index) => { const isCorrect = index === question.answerIndex; const isSelected = index === selected; const state = selected === null ? "" : isCorrect ? "answer-correct" : isSelected ? "answer-wrong" : "answer-muted"; return <button className={`answer-option ${state}`} key={option} type="button" onClick={() => choose(index)} disabled={selected !== null} aria-pressed={isSelected}><span className="answer-letter">{String.fromCharCode(65 + index)}</span><span>{option}</span><span className="answer-mark" aria-hidden="true">{selected !== null && isCorrect ? "✓" : selected !== null && isSelected ? "×" : "↗"}</span></button>; })}</div>{selected !== null && <div className={`quiz-feedback ${correct ? "feedback-correct" : "feedback-wrong"}`}><p><strong>{correct ? "Correct." : "Not quite."}</strong> {correct ? question.correctFeedback : question.incorrectFeedback}</p><CitationLinks sourceIds={question.sourceIds} sources={sources} /><button className="button button-next" type="button" onClick={next}>{questionIndex === questions.length - 1 ? "See results" : "Next question"} →</button></div>}</> : <p>Quiz content is unavailable.</p>}</div></section>;
}

export function Sources({ sources }: { sources: Source[] }) {
  const [open, setOpen] = useState(false);
  return <section className="sources-section" id="sources" aria-labelledby="sources-title"><div className="sources-heading"><div><p className="eyebrow">Read beyond the lights</p><h2 id="sources-title">Sources & <em>field notes</em></h2></div><p>NOAA references support the depth ranges and explanations in this short introduction.</p></div><button type="button" className="sources-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)}><span>OPEN THE REFERENCE LIBRARY <b>{String(sources.length).padStart(2, "0")} SOURCES</b></span><span className={open ? "toggle-open" : ""} aria-hidden="true">＋</span></button>{open && <ol className="source-list">{sources.map((source, index) => <li key={source.id}><span className="source-index">{String(index + 1).padStart(2, "0")}</span><div><a href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a><p>{source.publisher}</p></div></li>)}</ol>}<p className="source-note">Educational overview only. Depth categories are useful guides, not sharp boundaries, and this visualization is not to scale.</p></section>;
}

export function SiteFooter({ contact }: { contact: OceanContent["contact"] }) {
  const linkedIn = isValidLinkedInUrl(contact.linkedinUrl);
  const handshake = isValidHandshakeUrl(contact.handshakeUrl);
  return <footer className="site-footer"><div className="footer-top"><div className="footer-brand"><a className="wordmark" href="#top"><img src="/ocean-mark.svg" alt="" width="34" height="34" /><span>ABYSSAL <i>ATLAS</i></span></a><p>A field guide to the world<br />below the sunlight.</p></div><div className="footer-contact"><p className="eyebrow">AN EXPEDITION BY</p><p className="footer-name">{contact.displayName || "[YOUR_NAME]"}</p><p className="footer-note">{contact.note}</p></div><div className="footer-social"><p className="eyebrow">FIND ME ON</p>{linkedIn ? <a href={contact.linkedinUrl} target="_blank" rel="noreferrer">LinkedIn ↗</a> : <span className="footer-placeholder">LinkedIn · [LINKEDIN_URL]</span>}{handshake ? <a href={contact.handshakeUrl} target="_blank" rel="noreferrer">Handshake ↗</a> : <span className="footer-placeholder">Handshake · [HANDSHAKE_URL]</span>}</div></div><div className="footer-bottom"><span>BUILT FOR THE CURIOUS</span><span>ILLUSTRATIVE · NOT TO SCALE</span><a href="#top">BACK TO SURFACE ↑</a></div></footer>;
}
