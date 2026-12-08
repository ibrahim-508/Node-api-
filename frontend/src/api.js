import { useAuth } from "@clerk/clerk-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export function useApi() {
  const { getToken } = useAuth();

  async function request(path, options = {}) {
    const token = await getToken();

    const response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
    });

    if (!response.ok) {
      const body = await response.json().catch(() => null);
      throw new Error(body?.detail || `Request failed (${response.status})`);
    }

    return response.json();
  }

  return {
    generateSet: (text) =>
      request("/api/generate", {
        method: "POST",
        body: JSON.stringify({ text }),
      }),
    fetchHistory: () => request("/api/history"),
    wakeServer: () => request("/api/health"),
  };
}