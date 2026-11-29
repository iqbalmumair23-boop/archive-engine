import React from 'react';
import {AbsoluteFill, Img, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';

const SERIF = '"Playfair Display", Georgia, serif';
const SANS = 'Inter, "Helvetica Neue", Arial, sans-serif';

const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);

const fade = (frame: number, dur: number, fps: number, inS = 0.35, outS = 0.35) =>
  interpolate(frame, [0, inS * fps, dur - outS * fps, dur], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

// Chapter card: a huge faint year drifts behind; the small year, a gold rule that draws itself, and the
// title, whose words rise into place one after another. The background still drifts the other way.
export const ChapterCard: React.FC<{title: string; year?: string | number; durationInFrames: number; bg?: string}> = ({title, year, durationInFrames, bg}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const o = fade(frame, durationInFrames, fps, 0.5, 0.5);
  const p = interpolate(frame, [0, durationInFrames], [0, 1]);
  const line = interpolate(frame, [0.4 * fps, 1.2 * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeOut});
  const words = title.split(/\s+/);
  return (
    <AbsoluteFill style={{backgroundColor: '#000', alignItems: 'center', justifyContent: 'center', overflow: 'hidden'}}>
      {bg ? <Img src={bg} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', opacity: 0.24 * o, filter: 'grayscale(1) blur(2px)', transform: `scale(1.12) translateX(${interpolate(p, [0, 1], [30, -30])}px)`}} /> : null}
      {year ? <div style={{position: 'absolute', fontFamily: SERIF, fontWeight: 700, fontSize: 460, color: '#c9a86a', opacity: 0.07 * o, letterSpacing: -10, transform: `translateX(${interpolate(p, [0, 1], [-60, 60])}px)`}}>{year}</div> : null}
      <div style={{opacity: o, transform: `scale(${1 + 0.04 * p})`, textAlign: 'center', color: '#f3efe6'}}>
        {year ? <div style={{fontFamily: SANS, fontSize: 34, letterSpacing: interpolate(frame, [0, 1.2 * fps], [30, 18], {extrapolateRight: 'clamp'}), fontWeight: 500, opacity: 0.75, marginBottom: 18}}>{year}</div> : null}
        <div style={{width: 160 * line, height: 2, background: '#c9a86a', margin: '0 auto 26px'}} />
        <div style={{fontFamily: SERIF, fontSize: 104, fontWeight: 700, lineHeight: 1.05, maxWidth: 1500}}>
          {words.map((w, i) => {
            const a = interpolate(frame, [(0.35 + i * 0.09) * fps, (0.85 + i * 0.09) * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeOut});
            return <span key={i} style={{display: 'inline-block', opacity: a, transform: `translateY(${(1 - a) * 40}px)`, marginRight: '0.25em'}}>{w}</span>;
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// Year stamp: top-left, small caps sans, thin gold rule. When the story jumps in time the number rolls
// from the last year to the new one, and (with film.life) a life timeline slides up at the bottom with a
// marker travelling to the new year.
export const YearStamp: React.FC<{text: string; durationInFrames: number; fromYear?: number | null; life?: [number, number]}> = ({text, durationInFrames, fromYear, life}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const o = fade(frame, durationInFrames, fps);
  const x = interpolate(frame, [0, 0.4 * fps], [-14, 0], {extrapolateRight: 'clamp'});
  const m = /^(\D*)(\d{4})(.*)$/.exec(text);
  const to = m ? +m[2] : null;
  const roll = interpolate(frame, [0.1 * fps, 0.9 * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeOut});
  const shown = m && fromYear && to && fromYear !== to && Math.abs(to - fromYear) < 80 ? `${m[1]}${Math.round(fromYear + (to - fromYear) * roll)}${m[3]}` : text;
  return (
    <>
      <div style={{position: 'absolute', left: 72, top: 64, opacity: o, transform: `translateX(${x}px)`, display: 'flex', alignItems: 'center', gap: 16}}>
        <div style={{width: 3, height: 44, background: '#c9a86a'}} />
        <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 40, letterSpacing: 6, color: '#fff', textShadow: '0 2px 14px rgba(0,0,0,0.8)', fontVariantNumeric: 'tabular-nums'}}>{shown}</div>
      </div>
      {life && to && to >= life[0] && to <= life[1] ? <LifeBar life={life} from={fromYear && fromYear >= life[0] && fromYear <= life[1] ? fromYear : to} to={to} o={o} roll={roll} /> : null}
    </>
  );
};

const LifeBar: React.FC<{life: [number, number]; from: number; to: number; o: number; roll: number}> = ({life, from, to, o, roll}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const W = 1100;
  const pos = (y: number) => ((y - life[0]) / (life[1] - life[0])) * W;
  const up = interpolate(frame, [0, 0.45 * fps], [24, 0], {extrapolateRight: 'clamp', easing: easeOut});
  const draw = interpolate(frame, [0.05 * fps, 0.6 * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeOut});
  const x = pos(from) + (pos(to) - pos(from)) * roll;
  const label: React.CSSProperties = {position: 'absolute', top: 18, fontFamily: SANS, fontWeight: 600, fontSize: 26, letterSpacing: 3, color: '#e9e4d8', opacity: 0.8, textShadow: '0 2px 8px rgba(0,0,0,0.9)'};
  return (
    <div style={{position: 'absolute', left: (1920 - W) / 2, bottom: 70, width: W, height: 50, opacity: o, transform: `translateY(${up}px)`}}>
      <div style={{position: 'absolute', top: 0, left: 0, width: W * draw, height: 3, background: 'rgba(233,228,216,0.7)', boxShadow: '0 1px 6px rgba(0,0,0,0.8)'}} />
      <div style={{position: 'absolute', top: 0, left: 0, width: x, height: 3, background: '#e6c98a'}} />
      <div style={{position: 'absolute', top: -9, left: x - 10, width: 22, height: 22, borderRadius: 11, background: '#c9a86a', boxShadow: '0 0 14px rgba(201,168,106,0.9)'}} />
      <div style={{...label, left: 0}}>{life[0]}</div>
      <div style={{...label, right: 0}}>{life[1]}</div>
    </div>
  );
};

// Figure: a number that counts up on the right of the frame ($125 / a week), gold, with a label, over a
// soft dark band so it reads on any footage. Slides in, holds, fades.
export const Figure: React.FC<{value: number; prefix?: string; suffix?: string; label?: string; durationInFrames: number}> = ({value, prefix = '', suffix = '', label, durationInFrames}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const o = fade(frame, durationInFrames, fps, 0.3, 0.45);
  const c = interpolate(frame, [0.1 * fps, 1.3 * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeOut});
  const x = interpolate(frame, [0, 0.5 * fps], [60, 0], {extrapolateRight: 'clamp', easing: easeOut});
  const rule = interpolate(frame, [0.5 * fps, 1.1 * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeOut});
  const n = Math.round(value * c).toLocaleString('en-US');
  return (
    <AbsoluteFill style={{opacity: o, pointerEvents: 'none'}}>
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(0,0,0,0) 45%, rgba(0,0,0,0.62) 78%)'}} />
      <div style={{position: 'absolute', right: 120, top: '50%', transform: `translate(${x}px, -50%)`, textAlign: 'right'}}>
        <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: 150, lineHeight: 1, color: '#e6c98a', textShadow: '0 4px 30px rgba(0,0,0,0.8)', fontVariantNumeric: 'tabular-nums'}}>{prefix}{n}{suffix}</div>
        <div style={{width: 260 * rule, height: 2, background: '#c9a86a', margin: '18px 0 16px auto'}} />
        {label ? <div style={{fontFamily: SANS, fontSize: 30, letterSpacing: 6, textTransform: 'uppercase', color: '#f3efe6', textShadow: '0 2px 12px rgba(0,0,0,0.9)'}}>{label}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

// Light leak: a warm flare that sweeps across on a time jump, like the end of a film reel.
export const LightLeak: React.FC<{durationInFrames: number; seed?: number}> = ({durationInFrames, seed = 0}) => {
  const frame = useCurrentFrame();
  const p = frame / Math.max(1, durationInFrames);
  const o = interpolate(p, [0, 0.22, 1], [0, 0.6, 0], {extrapolateRight: 'clamp'});
  const dir = random(`leak${seed}`) > 0.5 ? 1 : -1;
  const x = 50 + dir * interpolate(p, [0, 1], [-55, 55]);
  const y = 30 + random(`leaky${seed}`) * 40;
  return (
    <AbsoluteFill style={{pointerEvents: 'none', mixBlendMode: 'screen', opacity: o}}>
      <AbsoluteFill style={{background: `radial-gradient(ellipse 45% 70% at ${x}% ${y}%, rgba(255,170,90,0.95) 0%, rgba(255,90,60,0.55) 35%, rgba(0,0,0,0) 70%)`}} />
      <AbsoluteFill style={{background: `radial-gradient(ellipse 25% 40% at ${x + dir * 12}% ${y + 10}%, rgba(255,230,180,0.8) 0%, rgba(0,0,0,0) 70%)`}} />
    </AbsoluteFill>
  );
};

// Lower third: name in serif, role in small spaced sans, bottom-left above the credit line.
export const LowerThird: React.FC<{name: string; role?: string; durationInFrames: number; high?: boolean}> = ({name, role, durationInFrames, high}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const o = fade(frame, durationInFrames, fps);
  const w = interpolate(frame, [0, 0.5 * fps], [0, 1], {extrapolateRight: 'clamp', easing: (x) => 1 - Math.pow(1 - x, 3)});
  return (
    <div style={{position: 'absolute', left: 80, bottom: high ? 190 : 120, opacity: o}}>
      <div style={{fontFamily: SERIF, fontSize: 52, fontWeight: 700, color: '#fff', textShadow: '0 2px 16px rgba(0,0,0,0.85)'}}>{name}</div>
      <div style={{width: 340 * w, height: 2, background: '#c9a86a', margin: '10px 0'}} />
      {role ? <div style={{fontFamily: SANS, fontSize: 24, letterSpacing: 4, textTransform: 'uppercase', color: '#e9e4d8', textShadow: '0 2px 10px rgba(0,0,0,0.9)'}}>{role}</div> : null}
    </div>
  );
};

// Subtitles for a soundbite: the words appear in step, white on a soft shadow, bottom centre.
export const Subtitle: React.FC<{text: string; durationInFrames: number}> = ({text, durationInFrames}) => {
  const frame = useCurrentFrame();
  const words = text.split(/\s+/).filter(Boolean);
  const shown = Math.ceil(interpolate(frame, [0, durationInFrames * 0.85], [1, words.length], {extrapolateRight: 'clamp'}));
  return (
    <div style={{position: 'absolute', left: 0, right: 0, bottom: 78, textAlign: 'center'}}>
      <span style={{fontFamily: SANS, fontWeight: 600, fontSize: 46, lineHeight: 1.3, color: '#fff', background: 'rgba(0,0,0,0.45)', padding: '6px 18px', borderRadius: 6, boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone'}}>
        {words.slice(0, shown).join(' ')}
        <span style={{opacity: 0}}>{' ' + words.slice(shown).join(' ')}</span>
      </span>
    </div>
  );
};

// Quote card: aged paper, the quote in serif italic, attribution under it. Words fade in one by one.
export const QuoteCard: React.FC<{quote: string; by?: string; durationInFrames: number; bg?: string}> = ({quote, by, durationInFrames, bg}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const words = quote.split(/\s+/);
  const per = Math.max(1, Math.min(0.12 * fps, (durationInFrames * 0.6) / words.length));
  const o = fade(frame, durationInFrames, fps, 0.4, 0.4);
  return (
    <AbsoluteFill style={{backgroundColor: '#0c0b09', alignItems: 'center', justifyContent: 'center', opacity: o}}>
      {bg ? <Img src={bg} style={{position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', opacity: 0.2, filter: 'grayscale(1) blur(5px)', transform: `scale(${interpolate(frame, [0, durationInFrames], [1.08, 1.18])})`}} /> : null}
      <div style={{maxWidth: 1380, textAlign: 'center', padding: 40}}>
        <div style={{fontFamily: SERIF, fontSize: 150, lineHeight: 0.6, color: '#c9a86a', opacity: 0.8, transform: `scale(${interpolate(frame, [0, 0.5 * fps], [1.6, 1], {extrapolateRight: 'clamp', easing: easeOut})})`}}>&ldquo;</div>
        <div style={{fontFamily: SERIF, fontStyle: 'italic', fontSize: words.length > 30 ? 52 : 64, lineHeight: 1.35, color: '#f3efe6'}}>
          {words.map((w, i) => (
            <span key={i} style={{opacity: interpolate(frame, [i * per, i * per + 0.3 * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}}>{w} </span>
          ))}
        </div>
        {by ? <div style={{fontFamily: SANS, fontSize: 28, letterSpacing: 5, textTransform: 'uppercase', color: '#c9a86a', marginTop: 34}}>&mdash; {by}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

// The film look over everything: fine animated grain and a soft vignette, so footage from 1962
// and 1994 feels like one film. Strength comes from film.look.
export const FilmLook: React.FC<{grain?: number; vignette?: number}> = ({grain = 0.06, vignette = 0.45}) => {
  const frame = useCurrentFrame();
  const seed = Math.floor(frame / 2);
  const ox = Math.floor(random(`gx${seed}`) * 200);
  const oy = Math.floor(random(`gy${seed}`) * 200);
  const noise = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='256' height='256'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='${seed % 50}'/><feColorMatrix values='0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 0 0.5  0 0 0 1 0'/></filter><rect width='256' height='256' filter='url(%23n)'/></svg>")`;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {grain > 0 ? <AbsoluteFill style={{backgroundImage: noise, backgroundPosition: `${ox}px ${oy}px`, opacity: grain, mixBlendMode: 'overlay'}} /> : null}
      {vignette > 0 ? <AbsoluteFill style={{background: `radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,${vignette}) 100%)`}} /> : null}
    </AbsoluteFill>
  );
};

// Kinetic text: a short punchline in big serif over a darkened frame. Words land one after another
// (scale down from 130 %, blur clearing), a gold rule draws under them. style 'title' = the film title.
export const Kinetic: React.FC<{text: string; kind?: string; durationInFrames: number}> = ({text, kind, durationInFrames}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const o = fade(frame, durationInFrames, fps, 0.2, 0.4);
  const words = text.split(/\s+/);
  const title = kind === 'title';
  const rule = interpolate(frame, [(0.2 + words.length * 0.12) * fps, (0.7 + words.length * 0.12) * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeOut});
  return (
    <AbsoluteFill style={{opacity: o, alignItems: 'center', justifyContent: 'center', pointerEvents: 'none'}}>
      <AbsoluteFill style={{background: `radial-gradient(ellipse at center, rgba(0,0,0,${title ? 0.75 : 0.6}) 0%, rgba(0,0,0,${title ? 0.85 : 0.35}) 100%)`}} />
      <div style={{position: 'relative', textAlign: 'center', maxWidth: 1600}}>
        {title ? <div style={{fontFamily: SANS, fontSize: 30, letterSpacing: 14, color: '#c9a86a', marginBottom: 22, opacity: rule}}>A NOSTALWOOD DOCUMENTARY</div> : null}
        <div style={{fontFamily: SERIF, fontWeight: 700, fontSize: title ? 118 : 112, lineHeight: 1.08, color: '#f6f1e6', textShadow: '0 6px 40px rgba(0,0,0,0.9)', textTransform: title ? 'uppercase' : undefined, letterSpacing: title ? 4 : 0}}>
          {words.map((w, i) => {
            const a = interpolate(frame, [(0.1 + i * 0.12) * fps, (0.45 + i * 0.12) * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: easeOut});
            return <span key={i} style={{display: 'inline-block', marginRight: '0.24em', opacity: a, transform: `scale(${1.3 - 0.3 * a})`, filter: `blur(${(1 - a) * 12}px)`}}>{w}</span>;
          })}
        </div>
        <div style={{width: 360 * rule, height: 3, background: '#c9a86a', margin: '26px auto 0'}} />
      </div>
    </AbsoluteFill>
  );
};

// Case file: a typed report card slides in on the right, lines type out, then a red stamp slams down.
export const CaseFile: React.FC<{title: string; lines: string[]; stamp?: string; durationInFrames: number}> = ({title, lines, stamp, durationInFrames}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const o = fade(frame, durationInFrames, fps, 0.25, 0.45);
  const slide = interpolate(frame, [0, 0.5 * fps], [700, 0], {extrapolateRight: 'clamp', easing: easeOut});
  const all = lines.join('\n');
  const typeEnd = Math.max(0.6 * fps, Math.min(durationInFrames * 0.6, all.length * 0.9));
  const typed = Math.floor(interpolate(frame, [0.45 * fps, 0.45 * fps + typeEnd], [0, all.length], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  const st = interpolate(frame, [0.5 * fps + typeEnd, 0.5 * fps + typeEnd + 0.18 * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const shown = all.slice(0, typed).split('\n');
  const MONO = '"Courier New", Courier, monospace';
  return (
    <AbsoluteFill style={{opacity: o, pointerEvents: 'none'}}>
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(0,0,0,0) 35%, rgba(0,0,0,0.55) 70%)'}} />
      <div style={{position: 'absolute', right: 110, top: '50%', width: 720, transform: `translate(${slide}px, -50%) rotate(-1.5deg)`,
        background: 'linear-gradient(180deg, #efe6cf, #e3d6b6)', padding: stamp ? '40px 46px 110px' : '40px 46px 46px', boxShadow: '0 24px 60px rgba(0,0,0,0.7)', color: '#2b2620'}}>
        <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 22, letterSpacing: 5, textTransform: 'uppercase', borderBottom: '2px solid #2b2620', paddingBottom: 12, marginBottom: 20}}>{title}</div>
        {shown.map((l, i) => <div key={i} style={{fontFamily: MONO, fontSize: 30, lineHeight: 1.5, whiteSpace: 'pre-wrap', minHeight: 45}}>{l}</div>)}
        {stamp && st > 0 ? (
          <div style={{position: 'absolute', right: 40, bottom: 28, transform: `rotate(-8deg) scale(${2 - st})`, opacity: st * 0.85,
            border: '5px solid #b3261e', color: '#b3261e', fontFamily: SANS, fontWeight: 600, fontSize: 40, letterSpacing: 6, padding: '6px 18px', mixBlendMode: 'multiply'}}>{stamp}</div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

// Film burn: the dip before a chapter burns out like the end of a reel instead of cutting to black.
export const FilmBurn: React.FC<{durationInFrames: number; seed?: number}> = ({durationInFrames, seed = 0}) => {
  const frame = useCurrentFrame();
  const p = frame / Math.max(1, durationInFrames);
  const x = 20 + random(`burn${seed}`) * 60;
  const y = 20 + random(`burny${seed}`) * 60;
  const r = interpolate(p, [0, 0.55], [0, 160], {extrapolateRight: 'clamp'});
  const black = interpolate(p, [0.45, 0.8], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{background: `radial-gradient(circle at ${x}% ${y}%, rgba(255,250,235,1) 0%, rgba(255,190,90,0.95) ${r * 0.25}%, rgba(200,70,20,0.85) ${r * 0.5}%, rgba(40,10,0,0.6) ${r * 0.75}%, rgba(0,0,0,0) ${r}%)`, mixBlendMode: 'screen'}} />
      <AbsoluteFill style={{backgroundColor: '#000', opacity: black}} />
    </AbsoluteFill>
  );
};
