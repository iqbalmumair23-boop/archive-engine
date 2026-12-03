import React from 'react';
import {AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';

// The "broadcast" style (film.style = "broadcast"): ON AIR vs OFF AIR.
//  - On air: archive shots play inside a period TV set or a studio monitor, with scanlines, flicker,
//    a VHS on-screen display (PLAY, date, running timecode) and a tracking glitch as each shot lands.
//  - Off air (beat.mode = "offair"): the record. The TV switches off and the picture runs clean and
//    full-frame, darker, with modern dark-mode type (beat.truth).
//  - Split (beat.split): the public story on an old TV on the left, the record clean on the right.

const SANS = 'Inter, "Helvetica Neue", Helvetica, Arial, sans-serif';
const MONO = '"VT323", "Courier New", Courier, monospace';
const W = 1920;
const H = 1080;

const ease = (x: number) => 1 - Math.pow(1 - x, 3);

// scanlines, flicker, rolling bar, edge darkening: everything that makes a picture read as a CRT
const CrtSurface: React.FC<{seed: number; strength?: number}> = ({seed, strength = 1}) => {
  const frame = useCurrentFrame();
  const flick = 0.05 + 0.05 * random(`fl${seed}-${frame}`);
  const bar = ((frame * 3 + random(`bar${seed}`) * 1000) % 1400) - 200;
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <AbsoluteFill style={{background: 'repeating-linear-gradient(0deg, rgba(0,0,0,0.28) 0px, rgba(0,0,0,0.28) 2px, rgba(255,255,255,0.02) 3px, rgba(0,0,0,0) 5px)', opacity: strength}} />
      <AbsoluteFill style={{backgroundColor: `rgba(255,255,255,${flick * strength})`, mixBlendMode: 'overlay'}} />
      <div style={{position: 'absolute', left: 0, right: 0, top: bar, height: 160, background: 'linear-gradient(180deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.05) 50%, rgba(255,255,255,0) 100%)', opacity: strength}} />
      <AbsoluteFill style={{boxShadow: 'inset 0 0 160px 40px rgba(0,0,0,0.85)', borderRadius: 'inherit'}} />
    </AbsoluteFill>
  );
};

// the first frames of a shot on tape: the picture tears sideways in bands and settles
const Tracking: React.FC<{seed: number}> = ({seed}) => {
  const frame = useCurrentFrame();
  if (frame > 9) return null;
  const k = 1 - frame / 9;
  const bands = Array.from({length: 5}, (_, i) => ({
    y: random(`ty${seed}-${i}-${Math.floor(frame / 2)}`) * 100,
    h: 1 + random(`th${seed}-${i}`) * 5,
  }));
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {bands.map((b, i) => (
        <div key={i} style={{position: 'absolute', left: 0, right: 0, top: `${b.y}%`, height: `${b.h}%`, opacity: 0.85 * k,
          background: 'repeating-linear-gradient(90deg, rgba(255,255,255,0.75) 0px, rgba(120,120,120,0.4) 3px, rgba(255,255,255,0.1) 7px)'}} />
      ))}
      <AbsoluteFill style={{backgroundColor: `rgba(255,255,255,${0.25 * k})`}} />
    </AbsoluteFill>
  );
};

const pad = (n: number, l = 2) => String(Math.floor(n)).padStart(l, '0');

// VHS on-screen display: PLAY at the top left for a moment, the date bottom left, a running counter bottom right
const Osd: React.FC<{seed: number; year?: string | number; clockFrom: number; scale?: number; play?: boolean}> = ({seed, year, clockFrom, scale = 1, play = true}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = clockFrom + frame / fps;
  const y = /\d{4}/.exec(String(year ?? ''))?.[0];
  const date = y ? `${y}` : '';   // only the year: a made-up day on screen would read as a fact
  const txt: React.CSSProperties = {position: 'absolute', fontFamily: MONO, fontSize: 46 * scale, color: '#f2f2f2', letterSpacing: 2 * scale,
    textShadow: '2px 0 rgba(255,0,60,0.55), -2px 0 rgba(0,200,255,0.55), 0 0 8px rgba(255,255,255,0.35)'};
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {play && frame < 1.6 * fps ? <div style={{...txt, left: 60 * scale, top: 46 * scale}}>PLAY ►</div> : null}
      {date ? <div style={{...txt, left: 60 * scale, bottom: 46 * scale}}>{date}</div> : null}
      <div style={{...txt, right: 60 * scale, bottom: 46 * scale}}>SP {pad(t / 3600, 1)}:{pad((t / 60) % 60)}:{pad(t % 60)}</div>
    </AbsoluteFill>
  );
};

// On air: the shot inside a set. kind 0 = 1960s wooden TV (4:3 screen), kind 1 = studio monitor (16:9, tally light)
export const OnAir: React.FC<{kind: number; seed: number; year?: string | number; clockFrom: number; durationInFrames: number; children: React.ReactNode}> = ({kind, seed, year, clockFrom, durationInFrames, children}) => {
  const frame = useCurrentFrame();
  const push = interpolate(frame, [0, durationInFrames], [1, 1.045]);
  const tv = kind % 2 === 0;
  const sw = tv ? 1040 : 1500;
  const sh = tv ? 780 : 844;
  const s = sh / H;            // the 1920x1080 picture scaled to the screen height, sides cropped on the 4:3 set
  const radius = tv ? 70 : 18;
  const screen = (
    <div style={{position: 'relative', width: sw, height: sh, borderRadius: radius, overflow: 'hidden', backgroundColor: '#000'}}>
      <div style={{position: 'absolute', left: (sw - W * s) / 2, top: 0, width: W, height: H, transform: `scale(${s})`, transformOrigin: '0 0', filter: 'contrast(1.08) saturate(0.85)'}}>
        {children}
      </div>
      <CrtSurface seed={seed} />
      <Tracking seed={seed} />
      <Osd seed={seed} year={year} clockFrom={clockFrom} scale={sh / H} />
      <AbsoluteFill style={{borderRadius: radius, background: 'radial-gradient(ellipse at 30% 20%, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 40%)'}} />
    </div>
  );
  return (
    <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, #2a2320 0%, #0d0b0a 60%, #050404 100%)', alignItems: 'center', justifyContent: 'center', overflow: 'hidden'}}>
      <div style={{transform: `scale(${push})`}}>
        {tv ? (
          <div style={{display: 'flex', alignItems: 'center', gap: 34, padding: '40px 40px 40px 46px', borderRadius: 54,
            background: 'linear-gradient(160deg, #6b4428 0%, #4a2d19 45%, #2f1c10 100%)',
            boxShadow: '0 40px 90px rgba(0,0,0,0.85), inset 0 2px 0 rgba(255,220,180,0.25), inset 0 -6px 18px rgba(0,0,0,0.6)'}}>
            <div style={{padding: 22, borderRadius: radius + 18, background: '#121010', boxShadow: 'inset 0 0 30px rgba(0,0,0,0.9)'}}>{screen}</div>
            <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 34, width: 120}}>
              {[0, 1].map((k) => (
                <div key={k} style={{width: 92, height: 92, borderRadius: 46, background: 'radial-gradient(circle at 35% 30%, #d8c7a8, #7b6a52 60%, #3b3226)',
                  boxShadow: '0 6px 14px rgba(0,0,0,0.6)', transform: `rotate(${(random(`k${seed}${k}`) - 0.5) * 120}deg)`, position: 'relative'}}>
                  <div style={{position: 'absolute', left: 43, top: 8, width: 6, height: 26, borderRadius: 3, background: '#2b241b'}} />
                </div>
              ))}
              <div style={{width: 100, height: 230, borderRadius: 10, background: 'repeating-linear-gradient(0deg, #2a1a0f 0px, #2a1a0f 6px, #5a3a22 8px, #2a1a0f 10px)'}} />
            </div>
          </div>
        ) : (
          <div style={{position: 'relative', padding: 30, borderRadius: 26, background: 'linear-gradient(180deg, #2b2d30, #141516)',
            boxShadow: '0 40px 90px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.12)'}}>
            {screen}
            <div style={{position: 'absolute', left: 40, bottom: 6, fontFamily: SANS, fontSize: 18, letterSpacing: 4, color: '#8d9196'}}>CAM {1 + Math.floor(random(`cam${seed}`) * 3)}</div>
            <div style={{position: 'absolute', right: 40, top: -42, display: 'flex', alignItems: 'center', gap: 10, padding: '6px 14px', borderRadius: 6, background: '#1b0b0b',
              color: '#ff4b3e', fontFamily: SANS, fontWeight: 700, fontSize: 22, letterSpacing: 4, boxShadow: '0 0 24px rgba(255,60,40,0.55)'}}>
              <div style={{width: 14, height: 14, borderRadius: 7, background: '#ff3b30', opacity: Math.floor(frame / 15) % 2 ? 1 : 0.45}} />ON AIR
            </div>
          </div>
        )}
      </div>
    </AbsoluteFill>
  );
};

// a channel change between two on-air shots: a burst of static
export const Static: React.FC<{lead: number; children: React.ReactNode}> = ({lead, children}) => {
  const frame = useCurrentFrame();
  const k = interpolate(frame, [0, lead], [1, 0], {extrapolateRight: 'clamp'});
  if (k <= 0) return <>{children}</>;
  const off = Math.floor(random(`st${frame}`) * 40);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{opacity: 1 - k * 0.6}}>{children}</AbsoluteFill>
      <AbsoluteFill style={{opacity: k * 0.9, mixBlendMode: 'screen',
        background: `repeating-linear-gradient(${frame % 2 ? 0 : 180}deg, rgba(255,255,255,0.9) ${off % 3}px, rgba(40,40,40,0.9) ${2 + (off % 4)}px, rgba(200,200,200,0.7) ${5 + (off % 5)}px)`}} />
    </AbsoluteFill>
  );
};

// Off air: the clean picture, a little darker, with OFF AIR in modern type at the top right
export const OffAir: React.FC<{children: React.ReactNode; text?: boolean}> = ({children, text}) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame, [0, 10], [0, 1], {extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{backgroundColor: '#0b0c0e'}}>
      <AbsoluteFill style={{filter: 'saturate(0.35) brightness(0.72) contrast(1.05)', transform: text ? 'translateX(24%) scale(0.82)' : undefined}}>{children}</AbsoluteFill>
      <AbsoluteFill style={{background: 'linear-gradient(90deg, rgba(11,12,14,0.85) 0%, rgba(11,12,14,0.35) 55%, rgba(11,12,14,0.1) 100%)'}} />
      <div style={{position: 'absolute', right: 72, top: 64, display: 'flex', alignItems: 'center', gap: 12, opacity: o, fontFamily: SANS, fontWeight: 600, fontSize: 22, letterSpacing: 6, color: '#e8eaed'}}>
        <div style={{width: 12, height: 12, borderRadius: 6, border: '2px solid #e8eaed'}} />OFF AIR
      </div>
    </AbsoluteFill>
  );
};

// the record, in modern dark-mode type: left-aligned, a thin accent bar, lines sliding up one after another
export const Truth: React.FC<{text: string; label?: string; durationInFrames: number}> = ({text, label = 'THE RECORD', durationInFrames}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const o = interpolate(frame, [0, 6, durationInFrames - 10, durationInFrames], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const lines = text.split(/\s*\/\s*|\n/);
  const bar = ease(interpolate(frame, [0, 0.5 * fps], [0, 1], {extrapolateRight: 'clamp'}));
  return (
    <AbsoluteFill style={{opacity: o, pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: 140, top: '50%', transform: 'translateY(-50%)', maxWidth: 1050, display: 'flex', gap: 34}}>
        <div style={{width: 6, alignSelf: 'stretch', background: '#5ee0c8', transform: `scaleY(${bar})`, transformOrigin: 'top'}} />
        <div>
          <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 24, letterSpacing: 8, color: '#5ee0c8', marginBottom: 22}}>{label}</div>
          {lines.map((l, i) => {
            const a = ease(interpolate(frame, [(0.15 + i * 0.22) * fps, (0.6 + i * 0.22) * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
            return <div key={i} style={{fontFamily: SANS, fontWeight: 700, fontSize: 74, lineHeight: 1.12, letterSpacing: -1, color: '#f5f6f7', opacity: a, transform: `translateY(${(1 - a) * 30}px)`}}>{l}</div>;
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

// CRT power-off: the picture squeezes to a bright line, the line to a dot, then black (reverse = power on)
export const PowerOff: React.FC<{durationInFrames: number; reverse?: boolean}> = ({durationInFrames, reverse}) => {
  const frame = useCurrentFrame();
  let p = frame / Math.max(1, durationInFrames - 1);
  if (reverse) p = 1 - p;
  const lineH = interpolate(p, [0, 0.45], [H, 4], {extrapolateRight: 'clamp', easing: ease});
  const lineW = interpolate(p, [0.45, 0.8], [W, 6], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease});
  const glow = interpolate(p, [0.3, 0.55, 0.95, 1], [0, 1, 0.8, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {/* black closes in from top and bottom, then from the sides */}
      <div style={{position: 'absolute', left: 0, right: 0, top: 0, height: (H - lineH) / 2, background: '#000'}} />
      <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: (H - lineH) / 2, background: '#000'}} />
      {p > 0.45 ? <AbsoluteFill style={{background: '#000'}} /> : null}
      <div style={{position: 'absolute', left: (W - lineW) / 2, top: (H - Math.max(4, Math.min(lineH, 14))) / 2, width: lineW, height: Math.max(4, Math.min(lineH, 14)),
        background: '#f4f8ff', opacity: glow, borderRadius: 7, boxShadow: '0 0 40px 12px rgba(200,225,255,0.8)'}} />
    </AbsoluteFill>
  );
};

// Split: left = on air (the public story), right = off air (the record). Straight or diagonal divide.
export const Split: React.FC<{left: React.ReactNode; right: React.ReactNode; leftLabel: string; rightLabel: string; leftText?: string; rightText?: string;
  diagonal?: boolean; seed: number; year?: string | number; clockFrom: number; durationInFrames: number}> = (p) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const open = ease(interpolate(frame, [0, 0.55 * fps], [0, 1], {extrapolateRight: 'clamp'}));
  const sk = p.diagonal ? 110 : 0;                     // half the horizontal lean of the divide
  const mid = W / 2;
  const lx = interpolate(open, [0, 1], [-W / 2, 0]);    // halves slide in from their own sides
  const rx = interpolate(open, [0, 1], [W / 2, 0]);
  const leftClip = `polygon(0 0, ${mid + sk}px 0, ${mid - sk}px 100%, 0 100%)`;
  const rightClip = `polygon(${mid + sk}px 0, 100% 0, 100% 100%, ${mid - sk}px 100%)`;
  const label = (t: string, side: 'l' | 'r'): React.CSSProperties => ({position: 'absolute', top: 70, [side === 'l' ? 'left' : 'right']: 80,
    fontFamily: side === 'l' ? MONO : SANS, fontWeight: side === 'l' ? 400 : 700, fontSize: side === 'l' ? 52 : 26, letterSpacing: side === 'l' ? 4 : 8,
    color: side === 'l' ? '#ffd27a' : '#5ee0c8', textShadow: side === 'l' ? '2px 0 rgba(255,0,60,0.5), -2px 0 rgba(0,200,255,0.5)' : 'none', opacity: open});
  const txtA = ease(interpolate(frame, [0.6 * fps, 1.1 * fps], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}));
  return (
    <AbsoluteFill style={{backgroundColor: '#000'}}>
      <AbsoluteFill style={{clipPath: leftClip, transform: `translateX(${lx}px)`}}>
        <AbsoluteFill style={{transform: `translateX(${-W / 4 + sk / 2}px)`, filter: 'sepia(0.35) saturate(0.8) contrast(1.1)'}}>{p.left}</AbsoluteFill>
        <CrtSurface seed={p.seed} />
        <Osd seed={p.seed} year={p.year} clockFrom={p.clockFrom} scale={0.8} play={false} />
        <div style={label(p.leftLabel, 'l')}>{p.leftLabel}</div>
        {p.leftText ? <div style={{position: 'absolute', left: 80, bottom: 150, maxWidth: 720, fontFamily: '"Playfair Display", Georgia, serif', fontStyle: 'italic', fontSize: 50, lineHeight: 1.15, color: '#fff3dc', textShadow: '0 4px 24px rgba(0,0,0,0.9)', opacity: txtA}}>{p.leftText}</div> : null}
      </AbsoluteFill>
      <AbsoluteFill style={{clipPath: rightClip, transform: `translateX(${rx}px)`}}>
        <AbsoluteFill style={{transform: `translateX(${W / 4 - sk / 2}px)`, filter: 'saturate(0.3) brightness(0.7)'}}>{p.right}</AbsoluteFill>
        <AbsoluteFill style={{background: 'linear-gradient(0deg, rgba(11,12,14,0.9) 0%, rgba(11,12,14,0) 55%)'}} />
        <div style={label(p.rightLabel, 'r')}>{p.rightLabel}</div>
        {p.rightText ? <div style={{position: 'absolute', right: 80, bottom: 150, maxWidth: 780, textAlign: 'right', fontFamily: SANS, fontWeight: 700, fontSize: 52, lineHeight: 1.12, letterSpacing: -0.5, color: '#f5f6f7', opacity: txtA}}>{p.rightText}</div> : null}
      </AbsoluteFill>
      {/* the divide itself: a bright line drawn top to bottom */}
      <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
        <line x1={mid + sk} y1={0} x2={mid + sk - 2 * sk * open} y2={H * open} stroke="#f5f6f7" strokeWidth={5} style={{filter: 'drop-shadow(0 0 10px rgba(255,255,255,0.7))'}} />
      </svg>
    </AbsoluteFill>
  );
};
