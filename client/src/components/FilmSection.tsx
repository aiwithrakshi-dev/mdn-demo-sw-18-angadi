/*! Angadi · Design & developed by mydesignnexus — https://www.mydesignnexus.in/ · mydesignnexus */
import { useEffect, useRef, useState } from 'react';
import { Play, FileText, ArrowUpRight, Volume2 } from 'lucide-react';
import { Logo } from './angadi';
import { ASSETS } from '../lib/api';
import { CREDIT } from '../../../shared/credits';
import script from '../../../film/script.json';

type FilmChapter = { id: string; name: string; time: number };
type FilmManifest = {
  playbackEnabled?: boolean;
  syncPassed?: boolean;
  sync_passed?: boolean;
  mp4: string;
  mp4_720?: string;
  webm?: string;
  poster?: string;
  captions?: string;
  chapters?: string;
  duration?: number;
  chapterList?: FilmChapter[];
};

export function FilmSection() {
  const [meta, setMeta] = useState<FilmManifest | null>(null);
  const [playing, setPlaying] = useState(false);
  const [transcript, setTranscript] = useState(false);
  const [seek, setSeek] = useState(0);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/film/manifest.json', { signal: controller.signal })
      .then(response => {
        if (!response.ok || !response.headers.get('content-type')?.includes('json')) {
          throw new Error('Walkthrough metadata is unavailable.');
        }
        return response.json();
      })
      .then(value => { setMeta(value); setError(''); })
      .catch(reason => {
        if (reason.name !== 'AbortError') setError('The walkthrough could not load. Please try again.');
      });
    return () => controller.abort();
  }, [attempt]);

  const available = Boolean(meta?.mp4 && (meta.playbackEnabled || meta.syncPassed || meta.sync_passed));
  const validated = meta?.syncPassed === true || meta?.sync_passed === true;
  const chapters = meta?.chapterList ?? [];
  const duration = Number(meta?.duration ?? 0);
  const play = (time = 0) => {
    if (!available) return;
    setError('');
    setSeek(time);
    setPlaying(true);
  };

  useEffect(() => {
    const element = video.current;
    if (!playing || !element) return;
    let active = true;
    const position = () => { element.currentTime = seek; };
    if (element.readyState >= 1) position();
    else element.addEventListener('loadedmetadata', position, { once: true });
    void element.play().catch(reason => {
      if (active && reason.name !== 'AbortError') setError('Playback did not start. Use the video controls to play, or try again.');
    });
    element.focus({ preventScroll: true });
    return () => {
      active = false;
      element.removeEventListener('loadedmetadata', position);
    };
  }, [playing, seek]);

  const seconds = Math.floor(duration);
  const timeLabel = seconds ? `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : null;

  return <section id="film" tabIndex={-1} className="wrap film-section" aria-labelledby="film-title">
    <div className="section-top">
      <div>
        <div className="section-kicker">A little less typing. A lot more selling.</div>
        <h2 id="film-title" className="section-heading">The Angadi product walkthrough</h2>
        <p>Your first shop link to your next repeat customer. Here's the whole journey.</p>
      </div>
      <span className="small-link"><Volume2 size={16} /> Narrated product walkthrough</span>
    </div>
    <div className="film-preview">
      {playing && available && meta ? <video
        ref={video}
        className="video-player"
        aria-label="The Angadi product walkthrough"
        tabIndex={0}
        controls
        playsInline
        preload="none"
        crossOrigin="anonymous"
        poster={meta.poster}
        onError={() => setError('The video could not load. Please try again.')}
      >
        {window.innerWidth >= 768 && meta.webm && <source src={meta.webm} type="video/webm" />}
        <source src={window.innerWidth < 768 ? (meta.mp4_720 || meta.mp4) : meta.mp4} type="video/mp4" />
        {meta.captions && <track kind="captions" src={meta.captions} srcLang="en" label="English" default />}
        {meta.chapters && <track kind="chapters" src={meta.chapters} srcLang="en" label="Chapters" />}
        Your browser does not support embedded video. <a href={meta.mp4}>Open the walkthrough</a>.
      </video> : <>
        {meta?.poster ? <img className="video-player" src={meta.poster} alt="Angadi product walkthrough: from price to packed" width={1920} height={1080} loading="lazy" /> : <div className="film-poster-layout">
          <div className="film-poster-copy"><Logo small /><h3>Less “price?”<br />More <span>packed.</span></h3><p>From a shop link<br />to a repeat customer.</p></div>
          <img src={ASSETS.hero} alt="Illustrated papercraft market stall" width={720} height={540} style={{ maxWidth: '50%', objectFit: 'contain' }} />
        </div>}
        {available && <button id="film-play" className="play-main" aria-label="Play the Angadi product film" onClick={() => play()}><Play size={26} fill="currentColor" /></button>}
      </>}
    </div>
    {available && !validated && <p id="film-status" className="notice">Preview walkthrough. Final film synchronization and coverage checks are still in progress.</p>}
    {error && <div role="alert" className="notice"><p>{error}</p><button className="ag-button secondary" onClick={() => { setPlaying(false); setAttempt(value => value + 1); }}>Try again</button></div>}
    <div className="film-bottom">
      <span>{timeLabel && <><span className="mono">{timeLabel}</span> · </>}Voiceover generated with AI</span>
      <button className="small-link" style={{ background: 'none', border: 0 }} onClick={() => setTranscript(!transcript)} aria-expanded={transcript}><FileText size={16} />{transcript ? 'Close transcript' : 'Read the transcript'}<ArrowUpRight size={14} /></button>
      <a className="small-link" href={CREDIT.contact.link} target="_blank" rel="noopener noreferrer">Questions? Chat on WhatsApp <ArrowUpRight size={14} /></a>
    </div>
    {chapters.length > 0 && <div className="film-chapters" aria-label="Film chapters">{chapters.map(chapter => <button key={chapter.id} className="chip" disabled={!available} onClick={() => play(chapter.time)}>{chapter.name}</button>)}</div>}
    {transcript && <div className="transcript"><h3>Angadi product film transcript</h3>{script.chapters.map(chapter => <section key={chapter.id}><h4>{chapter.headline}</h4><p>{chapter.beats.map(beat => beat.text).join(' ')}</p></section>)}</div>}
  </section>;
}
