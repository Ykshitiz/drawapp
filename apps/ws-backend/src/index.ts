import { WebSocket, WebSocketServer } from "ws";
import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import { JWT_SECRET } from "@repo/backend-common/config";
import { prismaClient } from "@repo/db/client";

const wss = new WebSocketServer({ port: 8080 });

interface User {
  ws: WebSocket;
  rooms: string[];
  userId: string;
  isGuest: boolean;
}

const users: User[] = [];

function checkUser(token: string): string | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET);

    if (typeof decoded == "string") {
      return null;
    }

    if (!decoded || !decoded.userId) {
      return null;
    }

    return decoded.userId;
  } catch (e) {
    return null;
  }
}

function isNumericRoom(roomId: string) {
  return /^\d+$/.test(roomId);
}

function broadcast(roomId: string, payload: object, except?: WebSocket) {
  const data = JSON.stringify(payload);
  users.forEach((user) => {
    if (
      user.ws !== except &&
      user.rooms.includes(roomId) &&
      user.ws.readyState === WebSocket.OPEN
    ) {
      user.ws.send(data);
    }
  });
}

wss.on("connection", function connection(ws, request) {
  const url = request.url;
  if (!url) {
    return;
  }

  const queryParams = new URLSearchParams(url.split("?")[1] ?? "");
  const token = queryParams.get("token") || "";
  const decodedUserId = checkUser(token);

  // Anyone can connect. Guests get a temporary identity and are never
  // persisted to the database, so their drawings stay ephemeral.
  const isGuest = decodedUserId == null;
  const userId = decodedUserId ?? `guest-${randomUUID()}`;

  const user: User = {
    userId,
    rooms: [],
    ws,
    isGuest,
  };

  users.push(user);

  ws.on("message", async function message(data) {
    let parsedData: any;
    try {
      if (typeof data !== "string") {
        parsedData = JSON.parse(data.toString());
      } else {
        parsedData = JSON.parse(data);
      }
    } catch (e) {
      // Prevent server crashes due to malformed payloads
      return;
    }

    if (parsedData.type === "join_room") {
      const roomId = String(parsedData.roomId ?? "");
      if (roomId && !user.rooms.includes(roomId)) {
        user.rooms.push(roomId);
      }
      return;
    }

    if (parsedData.type === "leave_room") {
      const roomId = String(parsedData.roomId ?? "");
      user.rooms = user.rooms.filter((x) => x !== roomId);
      return;
    }

    if (parsedData.type === "chat") {
      const roomId = String(parsedData.roomId ?? "");
      const message = String(parsedData.message ?? "");

      // Only signed-in users editing a real database room are persisted.
      // Guest rooms (non-numeric ids) and guest users stay in-memory only.
      if (!user.isGuest && isNumericRoom(roomId)) {
        try {
          await prismaClient.chat.create({
            data: {
              roomId: Number(roomId),
              message,
              userId: user.userId,
            },
          });
        } catch (err) {
          console.error("Error saving chat:", err);
        }
      }

      // Broadcast even when persistence is skipped/failed so guests still
      // get real-time collaboration.
      broadcast(roomId, {
        type: "chat",
        message,
        roomId,
      });
      return;
    }

    if (parsedData.type === "undo") {
      const roomId = String(parsedData.roomId ?? "");
      let shapeId: string | null = parsedData.shapeId ?? null;

      if (!user.isGuest && isNumericRoom(roomId)) {
        try {
          const lastChat = await prismaClient.chat.findFirst({
            where: {
              roomId: Number(roomId),
              userId: user.userId,
            },
            orderBy: {
              id: "desc",
            },
          });

          if (!lastChat) {
            return;
          }

          await prismaClient.chat.delete({
            where: {
              id: lastChat.id,
            },
          });

          try {
            const msgData = JSON.parse(lastChat.message);
            shapeId = msgData.shape?.id ?? shapeId;
          } catch (e) {
            // Ignore parse errors, fall back to client-provided shapeId
          }
        } catch (err) {
          console.error("Error performing undo:", err);
          return;
        }
      }

      // Guests send the id of their own last shape. Without an id there is
      // nothing safe to remove, so ignore it.
      if (!shapeId) {
        return;
      }

      broadcast(roomId, {
        type: "undo",
        roomId,
        shapeId,
      });
      return;
    }

    if (parsedData.type === "cursor") {
      const roomId = String(parsedData.roomId ?? "");

      broadcast(
        roomId,
        {
          type: "cursor",
          userId: user.userId,
          x: parsedData.x,
          y: parsedData.y,
          roomId,
        },
        ws
      );
    }
  });

  ws.on("close", () => {
    const index = users.findIndex((x) => x.ws === ws);
    if (index !== -1) {
      users.splice(index, 1);
    }
  });
});
