import { Tool } from "@/components/Canvas";
import { getExistingShapes } from "./http";

export type Shape =
  | {
      id: string;
      type: "rect";
      x: number;
      y: number;
      width: number;
      height: number;
      strokeColor: string;
      strokeWidth: number;
      fillColor: string;
    }
  | {
      id: string;
      type: "circle";
      centerX: number;
      centerY: number;
      radius: number;
      strokeColor: string;
      strokeWidth: number;
      fillColor: string;
    }
  | {
      id: string;
      type: "pencil";
      points: { x: number; y: number }[];
      strokeColor: string;
      strokeWidth: number;
    }
  | {
      id: string;
      type: "line";
      startX: number;
      startY: number;
      endX: number;
      endY: number;
      strokeColor: string;
      strokeWidth: number;
    }
  | {
      id: string;
      type: "arrow";
      startX: number;
      startY: number;
      endX: number;
      endY: number;
      strokeColor: string;
      strokeWidth: number;
    }
  | {
      id: string;
      type: "text";
      x: number;
      y: number;
      text: string;
      strokeColor: string;
      fontSize: number;
    };

export class Game {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private existingShapes: Shape[];
  private roomId: string;
  private clicked: boolean;
  private isPanning: boolean = false;
  private startX = 0;
  private startY = 0;
  private lastPanX = 0;
  private lastPanY = 0;
  private selectedTool: Tool = "rect";

  // Persistence rules:
  // - numeric room ids belong to a database-backed room
  // - only signed-in users can persist to the database
  // - guest rooms (non-numeric ids) are saved in localStorage instead
  private isPersistentRoom: boolean;
  private canPersist: boolean;
  private storageKey: string;
  private localShapeIds: string[] = [];

  // Canvas Viewport Transforms
  public scale: number = 1;
  public panOffset = { x: 0, y: 0 };

  // Styling Attributes
  public strokeColor: string = "#ffffff";
  public fillColor: string = "transparent";
  public strokeWidth: number = 2;
  public fontSize: number = 20;

  // Collaborative Cursor Tracking
  private socket: WebSocket;
  private lastCursorSend: number = 0;
  private collaborators: Map<string, { x: number; y: number; lastSeen: number; color: string }> = new Map();

  // Temporary draw state
  private tempPoints: { x: number; y: number }[] = [];
  private currentEndX = 0;
  private currentEndY = 0;

  constructor(
    canvas: HTMLCanvasElement,
    roomId: string,
    socket: WebSocket,
    isGuest: boolean = false
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d")!;
    this.existingShapes = [];
    this.roomId = roomId;
    this.socket = socket;
    this.isPersistentRoom = /^\d+$/.test(roomId);
    this.canPersist = !isGuest && this.isPersistentRoom;
    this.storageKey = `drawapp:room:${roomId}`;
    this.clicked = false;
    this.init();
    this.initHandler();
    this.initMouseHandlers();
    this.initResizeHandler();
  }

  setTool(tool: Tool) {
    this.selectedTool = tool;
    this.clearcanvas();
  }

  destory() {
    this.canvas.removeEventListener("mousedown", this.mouseDownHandler);
    this.canvas.removeEventListener("mouseup", this.mouseUpHandler);
    this.canvas.removeEventListener("mousemove", this.mouseMoveHandler);
    this.canvas.removeEventListener("wheel", this.wheelHandler);
    window.removeEventListener("resize", this.resizeHandler);
  }

  async init() {
    if (!this.isPersistentRoom) {
      this.existingShapes = this.loadLocalShapes();
      this.clearcanvas();
      return;
    }

    try {
      this.existingShapes = await getExistingShapes(this.roomId);
      this.clearcanvas();
    } catch (e) {
      console.error("Error initializing shapes:", e);
    }
  }

  private loadLocalShapes(): Shape[] {
    if (typeof window === "undefined") return [];
    try {
      const raw = window.localStorage.getItem(this.storageKey);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as Shape[]) : [];
    } catch {
      return [];
    }
  }

  private persistLocal() {
    if (this.isPersistentRoom || typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        this.storageKey,
        JSON.stringify(this.existingShapes)
      );
    } catch {
      // Storage can be unavailable (private mode, quota, etc.)
    }
  }

  private sendMessage(payload: Record<string, unknown>) {
    if (this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(payload));
    }
  }

  initHandler() {
    this.socket.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);

        if (message.type === "chat") {
          const parsedData = JSON.parse(message.message);
          if (parsedData.shape) {
            // Remove previous version if shape has ID (e.g. for updates/replace)
            this.existingShapes = this.existingShapes.filter(s => s.id !== parsedData.shape.id);
            this.existingShapes.push(parsedData.shape);
            this.persistLocal();
            this.clearcanvas();
          }
        } else if (message.type === "undo") {
          const shapeId = message.shapeId;
          if (shapeId) {
            this.existingShapes = this.existingShapes.filter((s) => s.id !== shapeId);
          } else {
            // Fallback pop
            this.existingShapes.pop();
          }
          this.persistLocal();
          this.clearcanvas();
        } else if (message.type === "cursor") {
          const { userId, x, y } = message;
          if (!this.collaborators.has(userId)) {
            // Generate a random bright color for collaborator cursor
            const colors = ["#f87171", "#60a5fa", "#34d399", "#fbbf24", "#a78bfa", "#f472b6"];
            const color = colors[Math.floor(Math.random() * colors.length)];
            this.collaborators.set(userId, { x, y, lastSeen: Date.now(), color });
          } else {
            const data = this.collaborators.get(userId)!;
            data.x = x;
            data.y = y;
            data.lastSeen = Date.now();
          }
          this.clearcanvas();
        }
      } catch (e) {
        console.error("Error reading WS message:", e);
      }
    };
  }

  // Converts viewport screen coordinate to canvas world coordinate
  private toWorldCoords(screenX: number, screenY: number) {
    const rect = this.canvas.getBoundingClientRect();
    const x = screenX - rect.left;
    const y = screenY - rect.top;
    return {
      x: (x - this.panOffset.x) / this.scale,
      y: (y - this.panOffset.y) / this.scale,
    };
  }

  // Draw Grid background
  private drawGrid() {
    this.ctx.strokeStyle = "rgba(45, 45, 58, 0.4)";
    this.ctx.lineWidth = 1;

    const gridSize = 40;
    const startX = Math.floor(-this.panOffset.x / this.scale / gridSize) * gridSize;
    const endX = startX + this.canvas.width / this.scale + gridSize;
    const startY = Math.floor(-this.panOffset.y / this.scale / gridSize) * gridSize;
    const endY = startY + this.canvas.height / this.scale + gridSize;

    for (let x = startX; x < endX; x += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(x, startY);
      this.ctx.lineTo(x, endY);
      this.ctx.stroke();
    }

    for (let y = startY; y < endY; y += gridSize) {
      this.ctx.beginPath();
      this.ctx.moveTo(startX, y);
      this.ctx.lineTo(endX, y);
      this.ctx.stroke();
    }
  }

  public clearcanvas() {
    // Clear canvas
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Apply dark theme canvas background
    this.ctx.fillStyle = "#0c0c0e";
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    // Apply transformations
    this.ctx.save();
    this.ctx.translate(this.panOffset.x, this.panOffset.y);
    this.ctx.scale(this.scale, this.scale);

    // Render Grid
    this.drawGrid();

    // Render existing shapes
    this.existingShapes.forEach((shape) => {
      this.drawShape(shape);
    });

    // Render active/ongoing user drawing preview
    if (this.clicked && !this.isPanning) {
      this.drawActivePreview();
    }

    // Render collaborators cursors
    this.drawCollaborators();

    this.ctx.restore();
  }

  private drawShape(shape: Shape) {
    this.ctx.strokeStyle = shape.strokeColor;
    this.ctx.lineWidth = "strokeWidth" in shape ? shape.strokeWidth : 1;
    this.ctx.lineCap = "round";
    this.ctx.lineJoin = "round";

    if (shape.type === "rect") {
      if (shape.fillColor !== "transparent") {
        this.ctx.fillStyle = shape.fillColor;
        this.ctx.fillRect(shape.x, shape.y, shape.width, shape.height);
      }
      this.ctx.strokeRect(shape.x, shape.y, shape.width, shape.height);
    } else if (shape.type === "circle") {
      this.ctx.beginPath();
      this.ctx.arc(shape.centerX, shape.centerY, shape.radius, 0, Math.PI * 2);
      if (shape.fillColor !== "transparent") {
        this.ctx.fillStyle = shape.fillColor;
        this.ctx.fill();
      }
      this.ctx.stroke();
      this.ctx.closePath();
    } else if (shape.type === "line") {
      this.ctx.beginPath();
      this.ctx.moveTo(shape.startX, shape.startY);
      this.ctx.lineTo(shape.endX, shape.endY);
      this.ctx.stroke();
      this.ctx.closePath();
    } else if (shape.type === "pencil") {
      if (shape.points.length < 2) return;
      this.ctx.beginPath();
      this.ctx.moveTo(shape.points[0].x, shape.points[0].y);
      for (let i = 1; i < shape.points.length; i++) {
        this.ctx.lineTo(shape.points[i].x, shape.points[i].y);
      }
      this.ctx.stroke();
      this.ctx.closePath();
    } else if (shape.type === "arrow") {
      this.ctx.beginPath();
      this.ctx.moveTo(shape.startX, shape.startY);
      this.ctx.lineTo(shape.endX, shape.endY);
      this.ctx.stroke();

      const angle = Math.atan2(shape.endY - shape.startY, shape.endX - shape.startX);
      const headLength = 12 + shape.strokeWidth;
      this.ctx.beginPath();
      this.ctx.moveTo(shape.endX, shape.endY);
      this.ctx.lineTo(
        shape.endX - headLength * Math.cos(angle - Math.PI / 6),
        shape.endY - headLength * Math.sin(angle - Math.PI / 6)
      );
      this.ctx.moveTo(shape.endX, shape.endY);
      this.ctx.lineTo(
        shape.endX - headLength * Math.cos(angle + Math.PI / 6),
        shape.endY - headLength * Math.sin(angle + Math.PI / 6)
      );
      this.ctx.stroke();
      this.ctx.closePath();
    } else if (shape.type === "text") {
      this.ctx.fillStyle = shape.strokeColor;
      this.ctx.font = `${shape.fontSize}px sans-serif`;
      this.ctx.textBaseline = "top";
      this.ctx.fillText(shape.text, shape.x, shape.y);
    }
  }

  private drawActivePreview() {
    this.ctx.strokeStyle = this.strokeColor;
    this.ctx.lineWidth = this.strokeWidth;
    this.ctx.lineCap = "round";
    this.ctx.lineJoin = "round";

    const width = this.currentEndX - this.startX;
    const height = this.currentEndY - this.startY;

    if (this.selectedTool === "rect") {
      if (this.fillColor !== "transparent") {
        this.ctx.fillStyle = this.fillColor;
        this.ctx.fillRect(this.startX, this.startY, width, height);
      }
      this.ctx.strokeRect(this.startX, this.startY, width, height);
    } else if (this.selectedTool === "circle") {
      const radius = Math.max(Math.abs(width), Math.abs(height)) / 2;
      const cX = this.startX + (width > 0 ? radius : -radius);
      const cY = this.startY + (height > 0 ? radius : -radius);

      this.ctx.beginPath();
      this.ctx.arc(cX, cY, radius, 0, Math.PI * 2);
      if (this.fillColor !== "transparent") {
        this.ctx.fillStyle = this.fillColor;
        this.ctx.fill();
      }
      this.ctx.stroke();
      this.ctx.closePath();
    } else if (this.selectedTool === "line") {
      this.ctx.beginPath();
      this.ctx.moveTo(this.startX, this.startY);
      this.ctx.lineTo(this.currentEndX, this.currentEndY);
      this.ctx.stroke();
      this.ctx.closePath();
    } else if (this.selectedTool === "pencil") {
      if (this.tempPoints.length < 2) return;
      this.ctx.beginPath();
      this.ctx.moveTo(this.tempPoints[0].x, this.tempPoints[0].y);
      for (let i = 1; i < this.tempPoints.length; i++) {
        this.ctx.lineTo(this.tempPoints[i].x, this.tempPoints[i].y);
      }
      this.ctx.stroke();
      this.ctx.closePath();
    } else if (this.selectedTool === "arrow") {
      this.ctx.beginPath();
      this.ctx.moveTo(this.startX, this.startY);
      this.ctx.lineTo(this.currentEndX, this.currentEndY);
      this.ctx.stroke();

      const angle = Math.atan2(this.currentEndY - this.startY, this.currentEndX - this.startX);
      const headLength = 12 + this.strokeWidth;
      this.ctx.beginPath();
      this.ctx.moveTo(this.currentEndX, this.currentEndY);
      this.ctx.lineTo(
        this.currentEndX - headLength * Math.cos(angle - Math.PI / 6),
        this.currentEndY - headLength * Math.sin(angle - Math.PI / 6)
      );
      this.ctx.moveTo(this.currentEndX, this.currentEndY);
      this.ctx.lineTo(
        this.currentEndX - headLength * Math.cos(angle + Math.PI / 6),
        this.currentEndY - headLength * Math.sin(angle + Math.PI / 6)
      );
      this.ctx.stroke();
      this.ctx.closePath();
    }
  }

  private drawCollaborators() {
    const now = Date.now();
    this.collaborators.forEach((collaborator, userId) => {
      // Hide cursors idle for more than 10 seconds
      if (now - collaborator.lastSeen > 10000) {
        return;
      }

      this.ctx.fillStyle = collaborator.color;
      this.ctx.strokeStyle = "#ffffff";
      this.ctx.lineWidth = 1;

      // Draw cursor pointer path
      this.ctx.beginPath();
      this.ctx.moveTo(collaborator.x, collaborator.y);
      this.ctx.lineTo(collaborator.x + 12 / this.scale, collaborator.y + 12 / this.scale);
      this.ctx.lineTo(collaborator.x + 4 / this.scale, collaborator.y + 13 / this.scale);
      this.ctx.closePath();
      this.ctx.fill();
      this.ctx.stroke();

      // Render Label name banner
      this.ctx.fillStyle = collaborator.color;
      this.ctx.font = `${Math.max(10 / this.scale, 8)}px sans-serif`;
      const label = userId.startsWith("guest-")
        ? "Guest"
        : `Drawer #${userId.slice(0, 4)}`;
      const labelWidth = this.ctx.measureText(label).width;

      this.ctx.fillRect(
        collaborator.x + 10 / this.scale,
        collaborator.y + 12 / this.scale,
        labelWidth + 8 / this.scale,
        14 / this.scale
      );

      this.ctx.fillStyle = "#000000";
      this.ctx.fillText(
        label,
        collaborator.x + 14 / this.scale,
        collaborator.y + 13 / this.scale
      );
    });
  }

  public undo() {
    if (this.canPersist) {
      // The server finds the last persisted shape for this user and removes it.
      this.sendMessage({
        type: "undo",
        roomId: this.roomId,
      });
      return;
    }

    // Guests (and ephemeral rooms) can only undo their own local shapes.
    const shapeId = this.localShapeIds.pop();
    if (!shapeId) return;

    this.existingShapes = this.existingShapes.filter((s) => s.id !== shapeId);
    this.persistLocal();
    this.clearcanvas();

    this.sendMessage({
      type: "undo",
      roomId: this.roomId,
      shapeId,
    });
  }

  mouseDownHandler = (e: MouseEvent) => {
    // Check if middle click or Hand tool selected -> trigger panning
    if (e.button === 1 || this.selectedTool === "hand") {
      this.isPanning = true;
      this.lastPanX = e.clientX;
      this.lastPanY = e.clientY;
      return;
    }

    if (e.button !== 0) return; // Ignore right click

    const world = this.toWorldCoords(e.clientX, e.clientY);
    this.clicked = true;
    this.startX = world.x;
    this.startY = world.y;
    this.currentEndX = world.x;
    this.currentEndY = world.y;

    if (this.selectedTool === "pencil") {
      this.tempPoints = [{ x: world.x, y: world.y }];
    } else if (this.selectedTool === "text") {
      this.spawnTextInput(e.clientX, e.clientY, world.x, world.y);
      this.clicked = false;
    }
  };

  mouseUpHandler = (e: MouseEvent) => {
    if (this.isPanning) {
      this.isPanning = false;
      return;
    }

    if (!this.clicked) return;
    this.clicked = false;

    const world = this.toWorldCoords(e.clientX, e.clientY);
    this.currentEndX = world.x;
    this.currentEndY = world.y;

    let shape: Shape | null = null;
    const shapeId = crypto.randomUUID();

    const width = this.currentEndX - this.startX;
    const height = this.currentEndY - this.startY;

    if (this.selectedTool === "rect") {
      if (Math.abs(width) > 2 || Math.abs(height) > 2) {
        shape = {
          id: shapeId,
          type: "rect",
          x: width > 0 ? this.startX : this.currentEndX,
          y: height > 0 ? this.startY : this.currentEndY,
          width: Math.abs(width),
          height: Math.abs(height),
          strokeColor: this.strokeColor,
          strokeWidth: this.strokeWidth,
          fillColor: this.fillColor,
        };
      }
    } else if (this.selectedTool === "circle") {
      const radius = Math.max(Math.abs(width), Math.abs(height)) / 2;
      if (radius > 1) {
        shape = {
          id: shapeId,
          type: "circle",
          radius: radius,
          centerX: this.startX + (width > 0 ? radius : -radius),
          centerY: this.startY + (height > 0 ? radius : -radius),
          strokeColor: this.strokeColor,
          strokeWidth: this.strokeWidth,
          fillColor: this.fillColor,
        };
      }
    } else if (this.selectedTool === "line") {
      if (Math.abs(width) > 2 || Math.abs(height) > 2) {
        shape = {
          id: shapeId,
          type: "line",
          startX: this.startX,
          startY: this.startY,
          endX: this.currentEndX,
          endY: this.currentEndY,
          strokeColor: this.strokeColor,
          strokeWidth: this.strokeWidth,
        };
      }
    } else if (this.selectedTool === "pencil") {
      if (this.tempPoints.length >= 2) {
        shape = {
          id: shapeId,
          type: "pencil",
          points: [...this.tempPoints],
          strokeColor: this.strokeColor,
          strokeWidth: this.strokeWidth,
        };
      }
      this.tempPoints = [];
    } else if (this.selectedTool === "arrow") {
      if (Math.abs(width) > 2 || Math.abs(height) > 2) {
        shape = {
          id: shapeId,
          type: "arrow",
          startX: this.startX,
          startY: this.startY,
          endX: this.currentEndX,
          endY: this.currentEndY,
          strokeColor: this.strokeColor,
          strokeWidth: this.strokeWidth,
        };
      }
    }

    if (shape) {
      this.existingShapes.push(shape);
      this.localShapeIds.push(shape.id);
      this.persistLocal();
      this.sendMessage({
        type: "chat",
        message: JSON.stringify({
          shape,
        }),
        roomId: this.roomId,
      });
    }

    this.clearcanvas();
  };

  mouseMoveHandler = (e: MouseEvent) => {
    const world = this.toWorldCoords(e.clientX, e.clientY);

    // Throttle cursor positioning broadcast
    if (this.socket.readyState === WebSocket.OPEN) {
      const now = Date.now();
      if (now - this.lastCursorSend > 50) {
        this.sendMessage({
          type: "cursor",
          x: world.x,
          y: world.y,
          roomId: this.roomId,
        });
        this.lastCursorSend = now;
      }
    }

    if (this.isPanning) {
      this.panOffset.x += e.clientX - this.lastPanX;
      this.panOffset.y += e.clientY - this.lastPanY;
      this.lastPanX = e.clientX;
      this.lastPanY = e.clientY;
      this.clearcanvas();
      return;
    }

    if (this.clicked) {
      this.currentEndX = world.x;
      this.currentEndY = world.y;

      if (this.selectedTool === "pencil") {
        this.tempPoints.push({ x: world.x, y: world.y });
      }

      this.clearcanvas();
    }
  };

  wheelHandler = (e: WheelEvent) => {
    e.preventDefault();
    const zoomFactor = 1.08;
    const rect = this.canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const oldScale = this.scale;
    const newScale = e.deltaY < 0 ? oldScale * zoomFactor : oldScale / zoomFactor;
    
    // Clamp zoom scale between 0.15 and 8
    this.scale = Math.min(Math.max(newScale, 0.15), 8);

    this.panOffset.x = mouseX - (mouseX - this.panOffset.x) * (this.scale / oldScale);
    this.panOffset.y = mouseY - (mouseY - this.panOffset.y) * (this.scale / oldScale);

    this.clearcanvas();
  };

  private spawnTextInput(screenX: number, screenY: number, worldX: number, worldY: number) {
    const input = document.createElement("input");
    input.type = "text";
    input.style.position = "fixed";
    input.style.left = `${screenX}px`;
    input.style.top = `${screenY}px`;
    input.style.font = `${this.fontSize}px sans-serif`;
    input.style.color = this.strokeColor;
    input.style.background = "transparent";
    input.style.border = "1px dashed #6366f1";
    input.style.outline = "none";
    input.style.padding = "2px 4px";
    input.style.zIndex = "1000";
    input.style.caretColor = this.strokeColor;
    
    document.body.appendChild(input);
    setTimeout(() => input.focus(), 0);

    const submitText = () => {
      const val = input.value.trim();
      if (val) {
        const shapeId = crypto.randomUUID();
        const shape: Shape = {
          id: shapeId,
          type: "text",
          x: worldX,
          y: worldY,
          text: val,
          strokeColor: this.strokeColor,
          fontSize: this.fontSize,
        };

        this.existingShapes.push(shape);
        this.localShapeIds.push(shape.id);
        this.persistLocal();
        this.sendMessage({
          type: "chat",
          message: JSON.stringify({
            shape,
          }),
          roomId: this.roomId,
        });
        this.clearcanvas();
      }
      cleanup();
    };

    const cleanup = () => {
      input.removeEventListener("blur", submitText);
      input.removeEventListener("keydown", keydownHandler);
      if (document.body.contains(input)) {
        document.body.removeChild(input);
      }
    };

    const keydownHandler = (event: KeyboardEvent) => {
      if (event.key === "Enter") {
        submitText();
      } else if (event.key === "Escape") {
        cleanup();
      }
    };

    input.addEventListener("blur", submitText);
    input.addEventListener("keydown", keydownHandler);
  }

  initMouseHandlers() {
    this.canvas.addEventListener("mousedown", this.mouseDownHandler);
    this.canvas.addEventListener("mouseup", this.mouseUpHandler);
    this.canvas.addEventListener("mousemove", this.mouseMoveHandler);
    this.canvas.addEventListener("wheel", this.wheelHandler, { passive: false });
  }

  resizeHandler = () => {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.clearcanvas();
  };

  initResizeHandler() {
    window.addEventListener("resize", this.resizeHandler);
  }
}
