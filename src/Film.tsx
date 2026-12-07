import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Sequence, continueRender, delayRender, interpolate, random, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import '@fontsource/playfair-display/700.css';
import '@fontsource/playfair-display/700-italic.css';
import '@fontsource/playfair-display/400-italic.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import {buildTimeline} from './timeline.mjs';
import type {Film as FilmT} from './types';
import {Stack} from './components/Stack';
import {OffAir, OnAir, PowerOff, Split, Static, Truth} from './components/Broadcast';
import {CaseFile, ChapterCard, Figure, FilmBurn, FilmLook, Kinetic, LightLeak, LowerThird, QuoteCard, Subtitle, YearStamp} from './components/Overlays';
import {Footnote} from './components/Footnote';
import {Missing} from './components/Missing';

export const Film: React.FC<{film: FilmT}> = ({film}) => {
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    document.fonts.ready.then(() => continueRender(handle));
  }, [handle]);

  const tl = buildTimeline(film);
  const fps = tl.fps;
  const id = film.id ?? 'sample';
  const url = (src: string) => staticFile(`films/${id}/${src}`);
  const frames = (from: number, dur: number) => {
    const a = Math.round(from * fps);
    return {from: a, durationInFrames: Math.max(1, Math.round((from + dur) * fps) - a)};
  };
  // a still for chapter and quote backgrounds: the first photo after that beat
  const nextStill = (bi: number) => {
    for (let k = bi + 1; k < film.beats.length; k++)
      for (const s of film.beats[k].shots ?? []) if (s.src && (s.kind === 'photo' || s.kind === 'poster')) return url(s.src);
    return undefined;
  };

  // broadcast style: which set each beat plays on (changes with the chapter) and the year shown on the tape
  const broadcast = film.style === 'broadcast';
  const setOf: number[] = [];
  const yearOf: (string | number | undefined)[] = [];
  {
    let ch = 0;
    let yr: string | number | undefined;
    film.beats.forEach((b: any, bi: number) => {
      if (b.seg === 'chapter') { ch++; if (b.year) yr = b.year; }
      else if (b.year) yr = b.year;
      setOf[bi] = ch % 2;
      yearOf[bi] = yr;
    });
  }
  // film.show_credits = false: no source line on screen (the credits go in the description instead)
  const sh = (shot: any) => (film.show_credits === false && shot ? {...shot, credit: undefined} : shot);
  // film.tv = "some": only lines marked "mode": "onair" play inside the TV set; the rest run full-frame
  const tvSome = film.tv === 'some';
  const onAir = (it: any) => broadcast && (tvSome ? it.beat?.mode === 'onair' : it.beat?.mode !== 'offair') && (it.type === 'shot' || it.type === 'soundbite');
  const dress = (it: any, i: number, durationInFrames: number, body: React.ReactNode) => {
    if (!broadcast || !(it.type === 'shot' || it.type === 'soundbite')) return body;
    if (it.beat?.mode === 'offair') return <OffAir text={!!it.beat.truth}>{body}</OffAir>;
    if (!onAir(it)) return body;
    return <OnAir kind={setOf[it.bi] ?? 0} seed={i} year={yearOf[it.bi]} clockFrom={it.from} durationInFrames={durationInFrames}>{body}</OnAir>;
  };

  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      {tl.items.map((it: any, i: number) => {
        let f = frames(it.from, it.dur);
        // shot after shot: the new one starts a moment early and moves in over the old one
        const prev = tl.items[i - 1];
        const lead = (it.type === 'shot' || it.type === 'split') && prev && (prev.type === 'shot' || prev.type === 'soundbite' || prev.type === 'split') ? Math.min(Math.round(TRANSITION * fps), Math.round(prev.dur * fps * 0.4)) : 0;
        if (lead > 0) f = {from: f.from - lead, durationInFrames: f.durationInFrames + lead};
        // the shot before a chapter keeps playing under the film burn
        const next = tl.items[i + 1];
        if (next && next.type === 'dip' && it.type !== 'dip') f = {...f, durationInFrames: f.durationInFrames + Math.round(next.dur * fps)};
        let body: React.ReactNode = null;
        if (it.type === 'dip') body = <FilmBurn seed={i} durationInFrames={f.durationInFrames} />;
        else if (it.type === 'chapter') body = <ChapterCard title={it.beat.title} year={it.beat.year} durationInFrames={f.durationInFrames} bg={nextStill(it.bi)} />;
        else if (it.type === 'quote') body = <QuoteCard quote={it.beat.quote ?? it.beat.text} by={it.beat.by ?? it.beat.who} durationInFrames={f.durationInFrames} bg={nextStill(it.bi)} />;
        else if (it.type === 'soundbite')
          body = it.shot.src ? (
            <AbsoluteFill>
              {dress(it, i, f.durationInFrames, <Stack shot={sh(it.shot)} url={url(it.shot.src)} variant={i} durationInFrames={f.durationInFrames} />)}
              <Subtitle text={it.shot.say ?? it.shot.find ?? ''} durationInFrames={f.durationInFrames} />
            </AbsoluteFill>
          ) : (
            <Missing label={`soundbite: ${it.shot.find ?? it.shot.q ?? ''}`} />
          );
        else if (it.type === 'shot')
          body = it.shot.src ? (
            dress(it, i, f.durationInFrames, <Stack shot={sh(it.shot)} url={url(it.shot.src)} variant={i} durationInFrames={f.durationInFrames} />)
          ) : (
            <Missing label={`${it.shot.kind}: ${it.shot.q ?? it.shot.film ?? it.shot.url ?? ''}`} />
          );
        else if (it.type === 'split') {
          const sp = it.beat.split ?? {};
          const half = (s: any, k: number) => (s?.src ? <Stack shot={sh(s)} url={url(s.src)} variant={i + k} durationInFrames={f.durationInFrames} /> : <Missing label={`${s?.kind}: ${s?.q ?? ''}`} />);
          body = <Split left={half(it.shots[0], 0)} right={half(it.shots[1], 1)} leftLabel={sp.left ?? 'ON AIR'} rightLabel={sp.right ?? 'THE RECORD'}
            leftText={sp.left_text} rightText={sp.right_text} diagonal={sp.diagonal} seed={i} year={yearOf[it.bi]} clockFrom={it.from} durationInFrames={f.durationInFrames} />;
        }
        return (
          <Sequence key={i} {...f} name={`${it.type} ${it.bi ?? ''}`}>
            {lead > 0 && onAir(it) && onAir(prev) && it.bi !== prev.bi ? <Static lead={lead}>{body}</Static>
              : lead > 0 ? <Transition lead={lead} kind={onAir(it) && onAir(prev) ? 0 : Math.floor(random(`tr${i}`) * KINDS)}>{body}</Transition> : body}
          </Sequence>
        );
      })}
      <FilmLook grain={film.look?.grain} vignette={film.look?.vignette} />
      {tl.overlays.map((o: any, i: number) => {
        const f = frames(o.from, o.dur);
        const el =
          o.type === 'stamp' ? <YearStamp text={o.text} fromYear={o.fromYear} life={o.life} durationInFrames={f.durationInFrames} /> :
          o.type === 'figure' ? <Figure value={o.value} prefix={o.prefix} suffix={o.suffix} label={o.label} durationInFrames={f.durationInFrames} /> :
          o.type === 'leak' ? <LightLeak seed={o.seed} durationInFrames={f.durationInFrames} /> :
          o.type === 'kinetic' ? <Kinetic text={o.text} kind={o.kind} durationInFrames={f.durationInFrames} /> :
          o.type === 'truth' ? <Truth text={o.text} label={o.label} durationInFrames={f.durationInFrames} /> :
          o.type === 'power' ? <PowerOff reverse={o.reverse} durationInFrames={f.durationInFrames} /> :
          o.type === 'file' ? <CaseFile title={o.title} lines={o.lines} stamp={o.stamp} durationInFrames={f.durationInFrames} /> :
          o.type === 'lower' ? <LowerThird name={o.name} role={o.role} high={o.high} durationInFrames={f.durationInFrames} /> :
          <Footnote text={o.text} durationInFrames={f.durationInFrames} />;
        return (
          <Sequence key={`o${i}`} {...f} name={o.type}>
            {el}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

// How a shot arrives over the one before it, for the first `lead` frames:
// 0 dissolve, 1 zoom through, 2 whip from the right, 3 whip from the left, 4 flash, 5 push up.
const TRANSITION = 0.4; // seconds
const KINDS = 6;
const Transition: React.FC<{lead: number; kind: number; children: React.ReactNode}> = ({lead, kind, children}) => {
  const frame = useCurrentFrame();
  const {width} = useVideoConfig();
  const t = interpolate(frame, [0, lead], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (x) => 1 - Math.pow(1 - x, 3)});
  if (t >= 1) return <>{children}</>;
  let style: React.CSSProperties = {};
  let flash = 0;
  if (kind === 0) style = {opacity: t};
  else if (kind === 1) style = {opacity: Math.min(1, t * 1.6), transform: `scale(${1.25 - 0.25 * t})`, filter: `blur(${(1 - t) * 10}px)`};
  else if (kind === 2 || kind === 3) style = {transform: `translateX(${(kind === 2 ? 1 : -1) * (1 - t) * width * 0.6}px)`, filter: `blur(${(1 - t) * 24}px)`, opacity: Math.min(1, t * 2)};
  else if (kind === 4) { style = {opacity: t}; flash = interpolate(t, [0, 0.35, 1], [0, 0.85, 0]); }
  else style = {transform: `translateY(${(1 - t) * 40}%)`, opacity: Math.min(1, t * 1.5), filter: `blur(${(1 - t) * 12}px)`};
  return (
    <AbsoluteFill>
      <AbsoluteFill style={style}>{children}</AbsoluteFill>
      {flash > 0 ? <AbsoluteFill style={{backgroundColor: '#fff6e8', opacity: flash}} /> : null}
    </AbsoluteFill>
  );
};
