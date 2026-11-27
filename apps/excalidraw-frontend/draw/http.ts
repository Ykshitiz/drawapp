import { HTTP_BACKEND } from "@/config";
import axios from "axios";
import { Shape } from "./Game";

export async function getExistingShapes(roomId: string): Promise<Shape[]> {
  // Guest rooms use a non-numeric id and are never stored in the database.
  if (!/^\d+$/.test(roomId)) return [];

  try {
    const res = await axios.get(`${HTTP_BACKEND}/chats/${roomId}`);
    const messages = res.data.messages;
    if (!Array.isArray(messages)) return [];

    const shapes = messages
      .map((x: { message: string }) => {
        try {
          const messageData = JSON.parse(x.message);
          return messageData.shape ?? null;
        } catch {
          return null;
        }
      })
      .filter(Boolean) as Shape[];

    return shapes;
  } catch (err) {
    console.error("Failed to load existing shapes:", err);
    return [];
  }
}