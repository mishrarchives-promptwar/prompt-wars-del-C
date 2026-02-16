
import { GameStats } from "../types";

const STATS_FILENAME = 'bricks_2026_stats.json';

export const driveService = {
  async findStatsFile(token: string): Promise<string | null> {
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=name='${STATS_FILENAME}' and trashed=false`,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );
    const data = await response.json();
    return data.files?.length > 0 ? data.files[0].id : null;
  },

  async downloadStats(token: string, fileId: string): Promise<GameStats> {
    const response = await fetch(
      `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
      {
        headers: { Authorization: `Bearer ${token}` }
      }
    );
    return await response.json();
  },

  async uploadStats(token: string, stats: GameStats, fileId: string | null): Promise<void> {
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
  }
};
