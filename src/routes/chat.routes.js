const express = require("express");
const router = express.Router();
const ChatMessage = require("../models/Chatmessage");

// GET — historique d'une room
router.get("/room/:room", async (req, res) => {
  try {
    const messages = await ChatMessage.find({ room: req.params.room })
      .sort({ time: 1 })
      .limit(200);
    res.json(messages);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST — sauvegarder un message ET broadcaster via socket
router.post("/", async (req, res) => {
  try {
    const { room, sender, senderName, text, time } = req.body;

    if (!room || !sender || !text) {
      return res.status(400).json({ message: "room, sender et text sont requis" });
    }

    const msg = new ChatMessage({
      room,
      sender,
      senderName: senderName || "",
      text,
      time: time ? new Date(time) : new Date(),
    });

    await msg.save();

    // Broadcaster à tous les clients de cette room via socket.io
    const io = req.app.get("io");
    if (io) {
      io.emit(`chat_${room}`, msg);
    }

    res.status(201).json(msg);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;