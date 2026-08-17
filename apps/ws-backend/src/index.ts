import { WebSocket, WebSocketServer } from "ws";
import jwt, { JwtPayload } from "jsonwebtoken";
import { JWT_SECRET } from "@repo/backend-common/config";
import { prismaClient } from "@repo/db/client";

const wss = new WebSocketServer({ port: 8080 });

interface User {
  ws: WebSocket;
  rooms: string[];
  userId: string;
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
  return null;
}

wss.on("connection", function connection(ws, request) {
  const url = request.url;
  if (!url) {
    return;
  }
  const queryParams = new URLSearchParams(url.split("?")[1]);
  const token = queryParams.get("token") || "";
  const userId = checkUser(token);

  if (userId == null) {
    ws.close();
    return null;
  }

  users.push({
    userId,
    rooms: [],
    ws,
  });

  ws.on("message", async function message(data) {
    let parsedData;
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
      const user = users.find((x) => x.ws === ws);
      if (user && !user.rooms.includes(parsedData.roomId)) {
        user.rooms.push(parsedData.roomId);  
      }
    }

    if (parsedData.type === "leave_room") {
      const user = users.find((x) => x.ws === ws);
      if (!user) {
        return;
      }
      user.rooms = user.rooms.filter((x) => x !== parsedData.roomId && x !== parsedData.room);
    }

    if (parsedData.type === "chat") {
      const roomId = parsedData.roomId;
      const message = parsedData.message;

      try {
        await prismaClient.chat.create({
          data: {
            roomId: Number(roomId),
            message,
            userId,
          },
        });

        users.forEach((user) => {
          if (user.rooms.includes(roomId)) {
            user.ws.send(
              JSON.stringify({
                type: "chat",
                message: message,
                roomId,
              })
            );
          }
        });
      } catch (err) {
        console.error("Error saving/broadcasting chat:", err);
      }
    }

    if (parsedData.type === "undo") {
      const roomId = parsedData.roomId;
      try {
        const lastChat = await prismaClient.chat.findFirst({
          where: {
            roomId: Number(roomId),
            userId,
          },
          orderBy: {
            id: "desc",
          },
        });

        if (lastChat) {
          await prismaClient.chat.delete({
            where: {
              id: lastChat.id,
            },
          });

          let shapeId = null;
          try {
            const msgData = JSON.parse(lastChat.message);
            shapeId = msgData.shape?.id;
          } catch (e) {
            // Ignore parse errors
          }

          users.forEach((user) => {
            if (user.rooms.includes(roomId)) {
              user.ws.send(
                JSON.stringify({
                  type: "undo",
                  roomId,
                  shapeId,
                })
              );
            }
          });
        }
      } catch (err) {
        console.error("Error performing undo:", err);
      }
    }

    if (parsedData.type === "cursor") {
      const roomId = parsedData.roomId;
      const x = parsedData.x;
      const y = parsedData.y;

      users.forEach((user) => {
        if (user.ws !== ws && user.rooms.includes(roomId)) {
          user.ws.send(
            JSON.stringify({
              type: "cursor",
              userId,
              x,
              y,
              roomId,
            })
          );
        }
      });
    }
  });

  ws.on("close", () => {
    const index = users.findIndex((x) => x.ws === ws);
    if (index !== -1) {
      users.splice(index, 1);
    }
  });
});
