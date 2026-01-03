import express from 'express';
import cors from 'cors';
import { calculateSQI } from './sqi-engine.js';

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

let diagnosticPrompt = '';

app.post('/api/prompt', (req, res) => {
  diagnosticPrompt = req.body.prompt || '';
  res.json({ success: true, message: 'Prompt saved successfully' });
});


app.get('/api/prompt', (req, res) => {
  res.json({ prompt: diagnosticPrompt });
});


app.post('/api/compute-sqi', (req, res) => {
  try {
    const { studentData, diagnosticPromptVersion } = req.body;
    
    if (!studentData || !studentData.student_id || !studentData.attempts) {
      return res.status(400).json({ 
        error: 'Invalid student data. Required: student_id and attempts array' 
      });
    }

    const result = calculateSQI(studentData, diagnosticPromptVersion || 'v1');
    res.json(result);
  } catch (error) {
    console.error('Error computing SQI:', error);
    res.status(500).json({ error: error.message || 'Failed to compute SQI' });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

