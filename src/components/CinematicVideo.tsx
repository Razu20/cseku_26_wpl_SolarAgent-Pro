'use client';
/* global HTMLVideoElement, Navigator, IntersectionObserver */
import { useEffect, useRef, useState } from 'react';
import { FiPause, FiPlay } from 'react-icons/fi';
import { LocaleElement as L } from '../i18n/LocaleProvider';

export function CinematicVideo({ kind = 'solar', className = '' }: { kind?: 'solar' | 'wind' | 'hybrid'; className?: string }) {
  const container = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [paused, setPaused] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const poster = `/images/video-${kind}-poster.webp`;

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const update = () => setEnabled(!preference.matches && !connection?.saveData && !['slow-2g', '2g'].includes(connection?.effectiveType || ''));
    update(); preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    const node = container.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.05 });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const node = video.current;
    if (!node) return;
    const sync = () => {
      if (enabled && visible && !paused && !document.hidden && !failed) void node.play().catch(() => setPlaying(false));
      else node.pause();
    };
    sync(); document.addEventListener('visibilitychange', sync);
    return () => { document.removeEventListener('visibilitychange', sync); node.pause(); };
  }, [enabled, visible, paused, failed, kind]);

  return <div ref={container} className={`cinematic-video ${playing ? 'is-playing' : ''} ${className}`}>
    <img className="cinematic-poster" src={poster} alt="" aria-hidden="true" width="1280" height="720" />
    {enabled && !failed && <video key={kind} ref={video} src={`/videos/${kind === 'hybrid' ? 'hybrid-energy' : kind === 'wind' ? 'wind-farm' : 'solar-rooftop'}.mp4`} poster={poster} muted loop playsInline preload="none" aria-hidden="true" tabIndex={-1} onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} onError={() => { setFailed(true); setPlaying(false); }} />}
    <div className="cinematic-video-shade" aria-hidden="true" />
    {enabled && !failed && <L as="button" type="button" className="cinematic-playback" onClick={() => { if (playing) { setPaused(true); video.current?.pause(); } else { setPaused(false); void video.current?.play().catch(() => setPlaying(false)); } }} aria-label={paused || !playing ? 'Play background video' : 'Pause background video'}>{paused || !playing ? <FiPlay aria-hidden="true" /> : <FiPause aria-hidden="true" />}<L as="span">{paused || !playing ? 'Play video' : 'Pause video'}</L></L>}
  </div>;
}
