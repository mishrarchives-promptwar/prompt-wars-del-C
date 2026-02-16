
import { GoogleGenAI } from "@google/genai";
import { GameState } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getDirectorComment = async (gameState: GameState): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Current Game State:
      Score: ${gameState.score}
      Lines Cleared: ${gameState.rows}
      Level: ${gameState.level}
      Game Over: ${gameState.gameOver}

      Act as "The Director," a sassy, slightly arrogant, but ultimately encouraging coach of this Tetris-like competition.
      Provide a one-sentence reaction to the current status. Keep it punchy, short, and thematic.`,
      config: {
        thinkingConfig: { thinkingBudget: 0 }
      }
    });

    return response.text || "Keep those blocks moving, amateur!";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "I've lost my script! Just keep playing!";
  }
};
