/** The phone build: play audio files picked from the phone. Needs no desktop backend. */
import { useEffect, useRef, useState } from "react";
import { Pause, Play, SkipBack, SkipForward } from "lucide-react";
import "./phone.css";
import { OnlineSearch } from "./OnlineSearch";

interface Song {
  key: string;
  name: string;
  url: string;
}

const time = (s: number): string =>
  Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}` : "0:00";

export function LocalPlayer() {
  const audio = useRef<HTMLAudioElement>(null);
  const [songs, setSongs] = useState<Song[]>([]);
  const [current, setCurrent] = useState<Song | null>(null);
  const [query, setQuery] = useState("");
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"local" | "online">("local");

  // The launch intro (src/intro.ts) waits for this.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent("bytune-startup-ready", { detail: { reduceMotion: false } }));
  }, []);

  const add = (files: FileList | null): void => {
    const picked = Array.from(files ?? []).map((file) => ({
      key: `${file.name}:${file.size}`,
      name: file.name.replace(/\.[^.]+$/, ""),
      url: URL.createObjectURL(file),
    }));
    setSongs((old) => {
      const seen = new Set(old.map((s) => s.key));
      return [...old, ...picked.filter((s) => !seen.has(s.key) && seen.add(s.key))];
    });
  };

  const play = (song: Song): void => {
    const el = audio.current!;
    setError("");
    setCurrent(song);
    setPosition(0);
    setDuration(0);
    el.src = song.url;
    // A rejected play() is reported by the element's error event, or just leaves it paused.
    el.play().catch(() => undefined);
  };

  const step = (by: number): void => {
    const i = songs.findIndex((s) => s.key === current?.key);
    const next = songs[i + by];
    if (next) play(next);
  };

  const toggle = (): void => {
    const el = audio.current!;
    if (el.paused) el.play().catch(() => undefined);
    else el.pause();
  };

  const shown = songs.filter((s) => s.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <div className="phone-shell">
      <nav className="phone-music-tabs"><button aria-current={tab === "local" ? "page" : undefined} onClick={() => setTab("local")}>My music</button><button aria-current={tab === "online" ? "page" : undefined} onClick={() => setTab("online")}>Online search</button></nav>
      {tab === "local" ? <>
      <header className="phone-top phone-library-top">
        <label className="phone-add">
          Add songs
          <input
            type="file"
            accept="audio/*"
            multiple
            hidden
            onChange={(e) => {
              add(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        <input
          className="phone-search"
          type="search"
          placeholder="Search your songs"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </header>

      <main className="phone-list">
        {songs.length === 0 && <p>Tap “Add songs” and choose music files on your phone.</p>}
        {songs.length > 0 && shown.length === 0 && <p>No songs match “{query}”.</p>}
        {shown.map((s) => (
          <button key={s.key} aria-current={s.key === current?.key || undefined} onClick={() => play(s)}>
            {s.name}
          </button>
        ))}
      </main>

      {error && <p role="alert" className="phone-error">{error}</p>}

      {current && (
        <footer className="phone-player">
          <b>{current.name}</b>
          <input
            type="range"
            aria-label="Seek"
            min={0}
            max={duration || 1}
            step="any"
            value={Math.min(position, duration || 1)}
            onChange={(e) => {
              audio.current!.currentTime = Number(e.target.value);
              setPosition(Number(e.target.value));
            }}
          />
          <div className="phone-times">
            <span>{time(position)}</span>
            <span>{time(duration)}</span>
          </div>
          <div className="phone-transport">
            <button className="phone-icon" onClick={() => step(-1)} aria-label="Previous">
              <SkipBack />
            </button>
            <button className="phone-icon phone-play" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
              {playing ? <Pause /> : <Play />}
            </button>
            <button className="phone-icon" onClick={() => step(1)} aria-label="Next">
              <SkipForward />
            </button>
          </div>
        </footer>
      )}

      <audio
        ref={audio}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onTimeUpdate={(e) => setPosition(e.currentTarget.currentTime)}
        onDurationChange={(e) => setDuration(e.currentTarget.duration)}
        onEnded={() => step(1)}
        onError={() => setError("This file can't be played.")}
      />
      </> : <OnlineSearch />}
    </div>
  );
}
