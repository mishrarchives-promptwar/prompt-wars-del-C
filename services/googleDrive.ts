
import { GameStats } from "../types";

const STATS_FILENAME = 'bricks_2026_stats.json';

/**
 * DEFENSIVE SERVICE WRAPPER
 * Implements a safer interaction model for external APIs.
 */
export const driveService = {
  async findStatsFile(token: string | null): Promise<string | null> {
    if (!token) return null;
    try {
      const response = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=name='${STATS_FILENAME}' and trashed=false`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!response.ok) throw new Error("Drive API Error");
      const data = await response.json();
      return data.files?.length > 0 ? data.files[0].id : null;
    } catch (e) {
      console.error("Defensive: findStatsFile failed", e);
      return null;
    }
  },

  async downloadStats(token: string | null, fileId: string | null): Promise<GameStats | null> {
    if (!token || !fileId) return null;
    try {
      const response = await fetch(
        `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!response.ok) return null;
      return await response.json();
    } catch (e) {
      console.error("Defensive: downloadStats failed", e);
      return null;
    }
  },

  async uploadStats(token: string | null, stats: GameStats, fileId: string | null): Promise<void> {
    if (!token) return;
    try {
      const metadata = {
        name: STATS_FILENAME,
        mimeType: 'application/json',
      };

      const form = new FormData();
      form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
      form.append('file', new Blob([JSON.stringify(stats)], { type: 'application/json' }));

      const url = fileId
        ? `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=multipart`
        : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';

      await fetch(url, {
        method: fileId ? 'PATCH' : 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
    } catch (e) {
      console.error("Defensive: uploadStats failed", e);
    }
  }
};
