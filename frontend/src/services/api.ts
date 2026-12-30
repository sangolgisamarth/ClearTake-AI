import axios from "axios";

const api = axios.create({ baseURL: "http://127.0.0.1:8000", timeout: 120000 });

export interface UploadResult {
  id: string;
  name: string;
  size: number;
  duration: number;
  sample_rate: number;
  channels: number;
}

export const checkBackend = async () => (await api.get("/api/health")).data;

export const uploadAudio = async (file: File, onProgress: (p: number) => void) => {
  const body = new FormData();
  body.append("file", file);
  const res = await api.post<UploadResult>("/api/audio/upload", body, {
    onUploadProgress: (e) => e.total && onProgress(Math.round((e.loaded / e.total) * 100)),
  });
  return res.data;
};

export const cleanAudio = async (id: string, limitDb?: number) => {
  const res = await api.post<Blob>(`/api/audio/${id}/clean`, null, {
    params: { limit_db: limitDb },
    responseType: "blob",
    timeout: 0,
  });
  return res.data;
};

export default api;
