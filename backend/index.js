const express = require('express');
const cors = require('cors');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors());
app.use(express.json());

// In-memory storage for the current paper text (works for local single-user apps)
let currentPaperText = "";

// 1. PDF Upload Route
app.post('/api/upload-pdf', upload.single('paper'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No PDF file uploaded.' });
    if (!process.env.GEMINI_API_KEY) return res.status(500).json({ error: 'Gemini API key is missing.' });

    const pdfData = await pdfParse(req.file.buffer);
    currentPaperText = pdfData.text; // Save it so the Chat route can use it!

    const prompt = `
    You are an expert academic research assistant named Gnosis.
    Please read the following text extracted from a research paper and provide a beautifully formatted, plain-English summary. 
    Use markdown headers (##), bold text, and bullet points.
    Structure your response with:
    ## Overview
    (A brief explanation of what the paper is about)
    ## Main Methodology
    (How they conducted the research)
    ## Key Findings
    (What they discovered)

    Paper Text:
    ${currentPaperText.substring(0, 30000)}
    `;

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });
    const result = await model.generateContent(prompt);
    const response = await result.response;

    res.json({
      message: 'PDF successfully parsed and summarized!',
      pages: pdfData.numpages,
      summary: response.text()
    });
  } catch (error) {
    console.error("Error parsing PDF or calling Gemini:", error);
    res.status(500).json({ error: 'Failed to process PDF.' });
  }
});

// 2. Chat Route
app.post('/api/chat', async (req, res) => {
  try {
    const { message, history } = req.body;
    
    if (!currentPaperText) {
      return res.status(400).json({ error: 'Please upload a PDF first.' });
    }

    // Format the history for Gemini (it requires 'user' and 'model' roles)
    const formattedHistory = history.map(msg => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }]
    }));

    // We pass the paper text as a "System Instruction" so it always remembers the context
    const model = genAI.getGenerativeModel({ 
      model: "gemini-2.5-flash-lite",
      systemInstruction: "You are Gnosis. Answer the user's questions based ONLY on the following research paper text. Do not make up answers.\n\n" + currentPaperText.substring(0, 30000)
    });

    const chat = model.startChat({ history: formattedHistory });
    const result = await chat.sendMessage(message);
    const response = await result.response;

    res.json({ reply: response.text() });

  } catch (error) {
    console.error("Chat Error:", error);
    res.status(500).json({ error: 'Failed to generate response.' });
  }
});

// 3. Compare Second Paper Route
app.post('/api/compare-pdf', upload.single('paper'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No PDF file uploaded.' });
    if (!currentPaperText) return res.status(400).json({ error: 'Please upload the first paper before comparing.' });

    // Parse the second PDF
    const pdfData = await pdfParse(req.file.buffer);
    const secondPaperText = pdfData.text;

    // Ask Gemini to compare both
    const prompt = `
    You are an expert academic research assistant named Gnosis.
    Please compare the following two research papers.
    Highlight their similarities, differences in methodology, and any conflicting or complementary findings.
    Use markdown headers (##), bold text, and bullet points to format the comparison.

    ## First Paper:
    ${currentPaperText.substring(0, 15000)}

    ## Second Paper:
    ${secondPaperText.substring(0, 15000)}
    `;

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash-lite" });
    const result = await model.generateContent(prompt);
    const response = await result.response;

    res.json({
      comparisonSummary: response.text()
    });
  } catch (error) {
    console.error("Error comparing PDFs:", error);
    res.status(500).json({ error: 'Failed to process comparison.' });
  }
});

app.listen(PORT, () => console.log(`Server is running on http://localhost:${PORT}`));
