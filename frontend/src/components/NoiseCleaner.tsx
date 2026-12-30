import { useEffect, useState } from "react";
import { cleanAudio } from "../services/api";

export default function NoiseCleaner({ id }: { id: string }) {
  const [gentle, setGentle] = useState(false);
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");

  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);

  const run = async () => {
    setBusy(true);
    setError("");
    try {
      setUrl(URL.createObjectURL(await cleanAudio(id, gentle ? 12 : undefined)));
    } catch {
      setError("Noise removal failed. Check the backend terminal for the reason.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="step">
      <h2>Remove noise</h2>
      <label className="row">
        <input type="checkbox" checked={gentle} onChange={(e) => setGentle(e.target.checked)} />
        Gentle mode (keeps some background sound)
      </label>
      <div className="row">
        <button className="btn primary" onClick={run} disabled={busy}>
          {busy ? "Removing noise..." : "Remove noise"}
        </button>
        {busy && <span className="hint">The first run downloads the model, so it takes longer.</span>}
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {url && (
        <div className="step">
          <h2>Cleaned audio</h2>
          <audio controls src={url} />
          <a className="btn" href={url} download="cleaned.wav">Download cleaned audio</a>
        </div>
      )}
    </div>
  );
}
