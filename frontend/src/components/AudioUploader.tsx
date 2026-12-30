import { useEffect, useRef, useState } from "react";
import axios from "axios";
import WaveSurfer from "wavesurfer.js";
import { uploadAudio, type UploadResult } from "../services/api";
import NoiseCleaner from "./NoiseCleaner";

export default function AudioUploader() {
  const [file, setFile] = useState<File | null>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<UploadResult | null>(null);
  const [error, setError] = useState("");
  const [over, setOver] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const wave = useRef<WaveSurfer | null>(null);

  useEffect(() => {
    if (!file || !box.current) return;
    const url = URL.createObjectURL(file);
    const ws = WaveSurfer.create({
      container: box.current,
      url,
      height: 96,
      waveColor: "#b6bfd8",
      progressColor: "#2f4be0",
    });
    ws.on("play", () => setPlaying(true));
    ws.on("pause", () => setPlaying(false));
    wave.current = ws;
    return () => {
      ws.destroy();
      URL.revokeObjectURL(url);
    };
  }, [file]);

  const pick = (f?: File) => {
    if (!f || busy) return;
    setFile(f);
    setPlaying(false);
    setResult(null);
    setError("");
  };

  const send = async () => {
    if (!file) return;
    setBusy(true);
    setError("");
    setProgress(0);
    try {
      setResult(await uploadAudio(file, setProgress));
    } catch (e) {
      const detail = axios.isAxiosError(e) ? e.response?.data?.detail : null;
      setError(typeof detail === "string" ? detail : "Upload failed. Check that the backend is running.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="panel"
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        pick(e.dataTransfer.files[0]);
      }}>
      <label className={over ? "drop over" : "drop"}>
        <strong>{file ? file.name : "Drop your recording here"}</strong>
        <span>{file ? "Click to choose a different file" : "or click to browse. WAV, MP3, FLAC or OGG, up to 50 MB"}</span>
        <input type="file" className="sr-only" accept=".wav,.mp3,.flac,.ogg" disabled={busy}
          onChange={(e) => pick(e.target.files?.[0])} />
      </label>

      {file && (
        <div className="step">
          <div ref={box} />
          <div className="row">
            <button className="btn" onClick={() => wave.current?.playPause()}>
              {playing ? "Pause" : "Play"}
            </button>
            {!result && (
              <button className="btn primary" onClick={send} disabled={busy}>
                {busy ? `Uploading ${progress}%` : "Upload audio"}
              </button>
            )}
            {result && (
              <span className="hint" role="status">
                Uploaded: {result.duration} s, {result.sample_rate} Hz, {result.channels} channel(s)
              </span>
            )}
          </div>
        </div>
      )}

      {error && <p role="alert" className="error">{error}</p>}
      {result && <NoiseCleaner key={result.id} id={result.id} />}
    </section>
  );
}
