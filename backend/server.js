const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const Groq = require("groq-sdk");
require("dotenv").config();

const User = require("./models/User");
const Scan = require("./models/Scan");

const app = express();
const PORT = process.env.PORT || 3001;
const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

app.use(cors({ origin: "*" }));
app.use(express.json({ limit: "20mb" }));

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log("✅ MongoDB Connected"))
  .catch(err => console.error("❌ MongoDB Connection Error:", err));

// Middleware: Authenticate JWT
const authenticate = (req, res, next) => {
  const token = req.headers.authorization?.split(" ")[1];
  if (!token) return res.status(401).json({ error: "Access denied. No token provided." });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    res.status(400).json({ error: "Invalid token." });
  }
};

// --- AUTH ROUTES ---

app.post("/api/auth/signup", async (req, res) => {
  try {
    const { email, password } = req.body;
    let user = await User.findOne({ email });
    if (user) return res.status(400).json({ error: "User already exists" });

    user = new User({ email, password });
    await user.save();
    const token = jwt.sign({ userId: user._id, email: user.email }, process.env.JWT_SECRET);
    res.json({ token, user: { id: user._id, email: user.email } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await user.comparePassword(password))) {
      return res.status(400).json({ error: "Invalid email or password" });
    }
    const token = jwt.sign({ userId: user._id, email: user.email }, process.env.JWT_SECRET);
    res.json({ token, user: { id: user._id, email: user.email } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- SCAN ROUTES ---

app.post("/api/analyze", authenticate, async (req, res) => {
  try {
    const { image, mediaType } = req.body; // image is base64
    if (!image) return res.status(400).json({ error: "Image is required" });

    const prompt = `You are AgroDetect AI, an expert agricultural plant pathologist. Analyze this plant leaf image and respond ONLY with a valid JSON object.
JSON structure:
{
  "diseaseDetected": true/false,
  "diseaseName": "Name of disease or 'Healthy Plant'",
  "confidence": "85%",
  "severity": "Mild / Moderate / Severe / None",
  "cause": "Brief cause",
  "symptoms": "Visible symptoms",
  "treatment": "Recommended treatment",
  "prevention": "Prevention measures",
  "fertilizer": "Recommended fertilizer",
  "cropType": "Detected crop type"
}`;

    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            {
              type: "image_url",
              image_url: { url: `data:image/jpeg;base64,${image}` }
            }
          ],
        },
      ],
      model: "meta-llama/llama-4-scout-17b-16e-instruct",
      response_format: { type: "json_object" }
    });

    const result = JSON.parse(completion.choices[0].message.content);

    // Save to History
    const scan = new Scan({
       userId: req.user.userId,
       diseaseName: result.diseaseName,
       confidence: result.confidence,
       severity: result.severity,
       cropType: result.cropType,
       result: result,
       imageUrl: "base64_data_omitted" // Avoid bloating DB with large base64
    });
    await scan.save();

    res.json(result);
  } catch (err) {
    console.error("Groq/Scan Error:", err);
    res.status(500).json({ error: err.message });
  }
});

app.get("/api/history", authenticate, async (req, res) => {
  try {
    const scans = await Scan.find({ userId: req.user.userId }).sort({ scannedAt: -1 });
    res.json(scans);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- CHAT ROUTE ---

app.post("/api/chat", authenticate, async (req, res) => {
  try {
    const { messages, detectionResult } = req.body;
    const systemPrompt = `You are AgroBot, a friendly AI farming assistant. The farmer's scan: ${JSON.stringify(detectionResult)}. Answer concisely.`;
    
    const completion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        ...messages
      ],
      model: "llama-3.3-70b-versatile"
    });

    res.json({ reply: completion.choices[0].message.content });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`✅ AgroDetect backend running at http://localhost:${PORT}`);
});