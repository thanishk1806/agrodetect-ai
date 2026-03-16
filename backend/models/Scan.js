const mongoose = require('mongoose');

const scanSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  diseaseName: String,
  confidence: String,
  severity: String,
  cropType: String,
  imageUrl: String, // Store base64 or a link if we had cloud storage
  scannedAt: { type: Date, default: Date.now },
  result: Object // Store the full JSON from Groq
});

module.exports = mongoose.model('Scan', scanSchema);
