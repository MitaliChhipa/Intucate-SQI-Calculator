# Intucate SQI Calculator

Diagnostic Agent to Summary Customizer Agent Flow - Student Quality Index (SQI) Calculator

**Repository**: [https://github.com/MitaliChhipa/Intucate-SQI-Calculator](https://github.com/MitaliChhipa/Intucate-SQI-Calculator)

## Overview

This project implements a mini-flow that allows admins to:
1. Login with @intucate.com email
2. Paste Diagnostic Agent prompts
3. Upload/paste student attempt data (JSON/CSV)
4. Compute Student Quality Index (SQI) with topic and concept breakdowns
5. Generate JSON payload for Summary Customizer Agent

## Features

- **Mocked Login**: Accepts any @intucate.com email with 8+ character password
- **Admin Console**: 
  - Save Diagnostic Agent prompts
  - Upload/paste student data (JSON or CSV)
  - Compute SQI with comprehensive scoring
- **SQI Engine**: 
  - Overall SQI calculation
  - Topic-level SQI breakdown
  - Concept-level SQI breakdown
  - Ranked concepts with weights for Summary Customizer Agent
- **Export Options**: Download JSON or copy to clipboard

## Tech Stack

- **Frontend**: React 18 + TypeScript + Vite
- **Backend**: Node.js + Express
- **Styling**: CSS3 with modern gradients

## Project Structure

```
.
├── client/                 # React frontend
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── hooks/         # Custom hooks
│   │   └── ...
│   └── package.json
├── server/                 # Express backend
│   ├── index.js           # API server
│   ├── sqi-engine.js      # SQI calculation logic
│   └── package.json
└── package.json           # Root package.json
```

## Setup Instructions

### Prerequisites

- Node.js 18+ and npm installed

### Installation

1. **Clone the repository** (or navigate to project directory)

2. **Install all dependencies**:
   ```bash
   npm run install-all
   ```
   
   Or manually:
   ```bash
   npm install
   cd server && npm install && cd ..
   cd client && npm install && cd ..
   ```

### Running the Application

**Option 1: Run both frontend and backend together** (recommended):
```bash
npm run dev
```

**Option 2: Run separately**:

Terminal 1 (Backend):
```bash
npm run server
```

Terminal 2 (Frontend):
```bash
npm run client
```

The application will be available at:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001

## Usage

1. **Login**: 
   - Use any email ending with `@intucate.com`
   - Password must be at least 8 characters
   - Example: `admin@intucate.com` / `password123`

2. **Save Diagnostic Prompt**:
   - Paste your Diagnostic Agent prompt in the textarea
   - Click "Save Prompt" to store it

3. **Upload Student Data**:
   - Choose JSON or CSV format
   - Paste or upload student attempt data
   - Data should follow the schema:
     ```json
     {
       "student_id": "S123",
       "attempts": [
         {
           "topic": "Borrowing Costs",
           "concept": "Definitions",
           "importance": "A",
           "difficulty": "M",
           "type": "Practical",
           "case_based": false,
           "correct": true,
           "marks": 2,
           "neg_marks": 0.5,
           "expected_time_sec": 90,
           "time_spent_sec": 110,
           "marked_review": false,
           "revisits": 1
         }
       ]
     }
     ```

4. **Compute SQI**:
   - Click "Compute SQI" button
   - View results:
     - Overall SQI score
     - Topic scores
     - Concept scores
     - Ranked concepts with weights and reasons

5. **Export Results**:
   - Click "Download JSON" to save the payload
   - Click "Copy JSON" to copy to clipboard

## API Endpoints

### POST `/api/prompt`
Save diagnostic prompt
```json
{
  "prompt": "Your prompt text here..."
}
```

### GET `/api/prompt`
Retrieve saved diagnostic prompt

### POST `/api/compute-sqi`
Compute SQI for student data
```json
{
  "studentData": {
    "student_id": "S123",
    "attempts": [...]
  },
  "diagnosticPromptVersion": "v1"
}
```

Response:
```json
{
  "student_id": "S123",
  "overall_sqi": 74.2,
  "topic_scores": [...],
  "concept_scores": [...],
  "ranked_concepts_for_summary": [...],
  "metadata": {...}
}
```

## SQI Calculation Formula

The SQI engine implements:

1. **Base Score**: `correct ? marks : -neg_marks`
2. **Weights**:
   - Importance: A=1.0, B=0.7, C=0.5
   - Difficulty: E=0.6, M=1.0, H=1.4
   - Type: Practical=1.1, Theory=1.0
3. **Behavior Adjustments**:
   - Slow solve (>1.5x expected time): ×0.9
   - Very slow (>2x expected time): ×0.8
   - Marked for review but wrong: ×0.9
   - Revisited and corrected: +0.2 × marks bonus
4. **Normalization**: Clamped to 0-100 range

## Sample Data

See the project requirements document for sample student attempt data structure.

## Testing

### Unit Tests

Run the SQI engine unit tests:

```bash
cd server
npm test
```

### API Testing

To test the API endpoint directly:

```bash
curl -X POST http://localhost:3001/api/compute-sqi \
  -H "Content-Type: application/json" \
  -d @../sample-data.json
```

Or use the provided Postman collection (`postman-collection.json`) to test all endpoints.

## Build for Production

```bash
cd client
npm run build
```

The production build will be in `client/dist/`.

## Sample Data

A sample data file (`sample-data.json`) is included in the root directory for testing purposes. You can copy its contents and paste into the Admin Console.

## Demo Video

As per requirements, a demo video (60-90 seconds) should be created showing:
1. Login flow
2. Saving diagnostic prompt
3. Uploading/pasting student data
4. Computing SQI
5. Viewing results and downloading JSON

## Notes

- Session is stored in localStorage (mock authentication)
- Diagnostic prompts are stored in-memory (will reset on server restart)
- For production, consider using a database for persistent storage
- CSV parsing is basic - for complex CSV files with quoted fields, use JSON format instead

## License

MIT

