import express, { json } from "express";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { JWT_SECRET } from "@repo/backend-common/config";
import { middleware } from "./middleware";
import {
  CreateRoomSchema,
  CreateUserSchema,
  SigninSchema,
} from "@repo/common/types";
import { prismaClient } from "@repo/db/client";
import cors  from "cors";
const app = express();
app.use(json());
app.use(express.json());
app.use(cors())

app.post("/signup", async (req, res) => {
  const pasredData = CreateUserSchema.safeParse(req.body);
  if (!pasredData.success) {
    res.json({
      message: "Incorrect inputs",
    });
    return;
  }

  try {
    const hashedPassword = await bcrypt.hash(pasredData.data.password, 10);
    const user = await prismaClient.user.create({
      data: {
        email: pasredData.data?.username,
        password: hashedPassword,
        name: pasredData.data.name,
      },
    });
    res.json({
      userId: user.id,
    });
  } catch (e) {
    res.status(411).json({
      message: "user already exits with this username",
    });
  }
});

app.post("/signin", async (req, res) => {
  const pasredData = SigninSchema.safeParse(req.body);
  if (!pasredData.success) {
    return res.json({
      message: "Incorrect inputs",
    });
  }

  const user = await prismaClient.user.findFirst({
    where: {
      email: pasredData.data.username,
    },
  });

  if (!user) {
    res.status(403).json({
      message: "Not authorized",
    });
    return;
  }

  const isValidPassword = await bcrypt.compare(pasredData.data.password, user.password);
  if (!isValidPassword) {
    res.status(403).json({
      message: "Not authorized",
    });
    return;
  }

  const token = jwt.sign({ userId: user?.id }, JWT_SECRET);

  res.json({
    token,
  });
});

app.get("/me", middleware, (req, res) => {
  //@ts-ignore
  res.json({ userId: req.userId });
});

app.post("/room", middleware, async (req, res) => {
  const pasredData = CreateRoomSchema.safeParse(req.body);
  if (!pasredData.success) {
    return res.json({
      message: "Incorrect inputs",
    });
  }
  //@ts-ignore
  const userId = req.userId;

  try {
    const room = await prismaClient.room.create({
      data: {
        slug: pasredData.data.name,
        adminId: userId,
      },
    });
    res.json({
      roomId: room.id,
    });
  } catch (e) {
    res.status(411).json({
      message: "Room already exists with this name",
    });
  }
});

app.get("/rooms", middleware, async (req, res) => {
  //@ts-ignore
  const userId = req.userId;
  try {
    const rooms = await prismaClient.room.findMany({
      where: {
        adminId: userId,
      },
      orderBy: {
        id: "desc",
      },
    });
    res.json({
      rooms,
    });
  } catch (e) {
    res.status(500).json({
      message: "Internal server error",
    });
  }
});

app.get("/chats/:roomId", async (req, res) => {
  try {
    const roomId = Number(req.params.roomId);

    // Guest canvases use non-numeric room ids and are never persisted.
    if (!Number.isInteger(roomId)) {
      return res.json({ messages: [] });
    }

    const messages = await prismaClient.chat.findMany({
      where: {
        roomId: roomId,
      },
      orderBy: {
        id: "asc", 
      },
      take: 500,
    });

    res.json({
      messages,
    });
  } catch (e) {
    console.log("threr is an error")
    res.json({
      e
    });
  }
});
app.get("/room/:slug", async (req, res) => {
  const slug = req.params.slug;
  const room = await prismaClient.room.findFirst({
    where: {
      slug,
    },
  });

  res.json({
    room,
  });
});

app.listen(3001);
