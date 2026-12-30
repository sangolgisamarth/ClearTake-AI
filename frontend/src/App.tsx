import { useEffect, useState } from "react";
import AudioUploader from "./components/AudioUploader";
import Signal from "./components/Signal";
import { checkBackend } from "./services/api";

export default function App() {
  const [online, setOnline] = useState<boolean | null>(null);
  useEffect(() => {
    checkBackend().then(() => setOnline(true), () => setOnline(false));
  }, []);

  return (
    <main className="wrap">
      <header className="top">
        <span className="brand">ClearTake</span>
        <span className={online ? "status ok" : "status"} role="status">
          {online === null ? "Connecting" : online ? "Ready" : "Backend is not running"}
        </span>
      </header>
      <h1>Hear the voice, not the room.</h1>
      <p className="lead">Add a recording, remove the background noise, then compare and download the result.</p>
      <Signal />
      <AudioUploader />
    </main>
  );
}
