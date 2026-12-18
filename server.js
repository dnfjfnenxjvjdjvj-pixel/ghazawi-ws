const express = require("express");
const http = require("http");
const WebSocket = require("ws");
const { WebcastPushConnection } = require("tiktok-live-connector");

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

const PORT = process.env.PORT || 3000;
const TIKTOK_USERNAME = (process.env.TIKTOK_USERNAME || "").replace(/^@/, "").trim();

app.get("/", (req, res) => {
  res.send("ghazawi-ws is live");
});

function broadcast(payload) {
  const data = JSON.stringify(payload);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(data);
    }
  });
}

wss.on("connection", (ws) => {
  ws.send(JSON.stringify({ type: "status", message: "connected" }));
});

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  startTikTokListener();
});

function startTikTokListener() {
  if (!TIKTOK_USERNAME) {
    console.log("TIKTOK_USERNAME is not set yet.");
    return;
  }

  const tiktok = new WebcastPushConnection(TIKTOK_USERNAME);

  tiktok
    .connect()
    .then((state) => {
      console.log(`Connected to TikTok LIVE @${TIKTOK_USERNAME} (roomId: ${state.roomId})`);
      broadcast({ type: "tiktok_status", status: "connected", username: TIKTOK_USERNAME });
    })
    .catch((err) => {
      console.error("TikTok connect error:", err.message || err);
      broadcast({ type: "tiktok_status", status: "disconnected", error: err.message || String(err) });
      setTimeout(startTikTokListener, 15000);
    });

  tiktok.on("gift", (data) => {
    // في الهدايا المتكررة، ننتظر انتهاء الكومبو أو نرسل عند giftType !== 1
    if (data.giftType === 1 && !data.repeatEnd) {
      return;
    }

    const payload = {
      type: "gift",
      senderName: data.nickname || data.uniqueId || "مشاهد",
      uniqueId: data.uniqueId || "",
      giftName: data.giftName || "هدية",
      repeatCount: data.repeatCount || 1,
      avatarUrl: data.profilePictureUrl || ""
    };

    console.log("Gift received:", payload);
    broadcast(payload);
  });

  tiktok.on("disconnected", () => {
    console.log("TikTok LIVE disconnected, retrying...");
    setTimeout(startTikTokListener, 10000);
  });
}
