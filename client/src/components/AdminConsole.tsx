import { useState, useEffect } from 'react';
import { useAuth } from '../hooks/useAuth';
import { useNavigate } from 'react-router-dom';
import './AdminConsole.css';

interface Attempt {
  topic: string;
  concept: string;
  importance: string;
  difficulty: string;
  type: string;
  case_based: boolean;
  correct: boolean;
  marks: number;
  neg_marks: number;
  expected_time_sec: number;
  time_spent_sec: number;
  marked_review: boolean;
  revisits: number;
}

interface StudentData {
  student_id: string;
  attempts: Attempt[];
}

interface SQIResult {
  student_id: string;
  overall_sqi: number;
  topic_scores: Array<{ topic: string; sqi: number }>;
  concept_scores: Array<{ topic: string; concept: string; sqi: number }>;
  ranked_concepts_for_summary: Array<{
    topic: string;
    concept: string;
    weight: number;
    reasons: string[];
  }>;
  metadata: {
    diagnostic_prompt_version: string;
    computed_at: string;
    engine: string;
  };
}

function AdminConsole() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState('');
  const [dataInput, setDataInput] = useState('');
  const [result, setResult] = useState<SQIResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dataFormat, setDataFormat] = useState<'json' | 'csv'>('json');

  useEffect(() => {
    fetch('/api/prompt')
      .then(res => res.json())
      .then(data => {
        if (data.prompt) {
          setPrompt(data.prompt);
        }
      })
      .catch(console.error);
  }, []);

  const handleSavePrompt = async () => {
    try {
      const response = await fetch('/api/prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt }),
      });
      if (response.ok) {
        alert('Prompt saved successfully!');
      }
    } catch (err) {
      console.error('Error saving prompt:', err);
      alert('Failed to save prompt');
    }
  };

  const parseData = (input: string): StudentData | null => {
    try {
      if (dataFormat === 'json') {
        return JSON.parse(input);
      } else {
        const lines = input.trim().split('\n');
        if (lines.length < 2) return null;
        
        const headers = lines[0].split(',').map(h => h.trim());
        const attempts: Attempt[] = [];
        let studentId = '';

        for (let i = 1; i < lines.length; i++) {
          const values = lines[i].split(',').map(v => v.trim());
          const row: any = {};
          headers.forEach((header, idx) => {
            row[header] = values[idx];
          });

          if (row.student_id) studentId = row.student_id;
          
          attempts.push({
            topic: row.topic || '',
            concept: row.concept || '',
            importance: row.importance || 'C',
            difficulty: row.difficulty || 'M',
            type: row.type || 'Theory',
            case_based: row.case_based === 'true' || row.case_based === true,
            correct: row.correct === 'true' || row.correct === true,
            marks: parseFloat(row.marks) || 0,
            neg_marks: parseFloat(row.neg_marks) || 0,
            expected_time_sec: parseFloat(row.expected_time_sec) || 0,
            time_spent_sec: parseFloat(row.time_spent_sec) || 0,
            marked_review: row.marked_review === 'true' || row.marked_review === true,
            revisits: parseInt(row.revisits) || 0,
          });
        }

        return { student_id: studentId || 'S001', attempts };
      }
    } catch (err) {
      console.error('Parse error:', err);
      return null;
    }
  };

  const handleComputeSQI = async () => {
    setError('');
    setResult(null);
    setLoading(true);

    try {
      const studentData = parseData(dataInput);
      if (!studentData) {
        setError('Invalid data format. Please check your JSON/CSV.');
        setLoading(false);
        return;
      }

      const response = await fetch('/api/compute-sqi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentData,
          diagnosticPromptVersion: 'v1',
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to compute SQI');
      }

      const data = await response.json();
      setResult(data);
    } catch (err: any) {
      setError(err.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadJSON = () => {
    if (!result) return;
    const jsonStr = JSON.stringify(result, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'summary_customizer_input.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyJSON = async () => {
    if (!result) return;
    const jsonStr = JSON.stringify(result, null, 2);
    try {
      await navigator.clipboard.writeText(jsonStr);
      alert('JSON copied to clipboard!');
    } catch (err) {
      console.error('Failed to copy:', err);
      alert('Failed to copy to clipboard');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="admin-console">
      <header className="admin-header">
        <h1>Admin Console</h1>
        <button onClick={handleLogout} className="logout-button">
          Logout
        </button>
      </header>

      <div className="admin-content">
        <section className="section">
          <h2>Diagnostic Agent Prompt</h2>
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Paste your Diagnostic Agent Prompt here..."
            className="prompt-textarea"
            rows={6}
          />
          <button onClick={handleSavePrompt} className="save-button">
            Save Prompt
          </button>
        </section>

        <section className="section">
          <h2>Student Attempt Data</h2>
          <div className="format-selector">
            <label>
              <input
                type="radio"
                value="json"
                checked={dataFormat === 'json'}
                onChange={(e) => setDataFormat(e.target.value as 'json' | 'csv')}
              />
              JSON
            </label>
            <label>
              <input
                type="radio"
                value="csv"
                checked={dataFormat === 'csv'}
                onChange={(e) => setDataFormat(e.target.value as 'json' | 'csv')}
              />
              CSV
            </label>
          </div>
          <textarea
            value={dataInput}
            onChange={(e) => setDataInput(e.target.value)}
            placeholder={`Paste ${dataFormat.toUpperCase()} data here...`}
            className="data-textarea"
            rows={10}
          />
          <button
            onClick={handleComputeSQI}
            className="compute-button"
            disabled={loading || !dataInput.trim()}
          >
            {loading ? 'Computing...' : 'Compute SQI'}
          </button>
          {error && <div className="error-message">{error}</div>}
        </section>

        {result && (
          <section className="section results-section">
            <div className="results-header">
              <h2>SQI Results</h2>
              <div className="action-buttons">
                <button onClick={handleDownloadJSON} className="download-button">
                  Download JSON
                </button>
                <button onClick={handleCopyJSON} className="copy-button">
                  Copy JSON
                </button>
              </div>
            </div>

            <div className="result-card overall-sqi">
              <h3>Overall SQI</h3>
              <div className="sqi-value">{result.overall_sqi.toFixed(1)}</div>
            </div>

            <div className="results-grid">
              <div className="result-card">
                <h3>Topic Scores</h3>
                <div className="scores-list">
                  {result.topic_scores.map((ts, idx) => (
                    <div key={idx} className="score-item">
                      <span className="score-label">{ts.topic}</span>
                      <span className="score-value">{ts.sqi.toFixed(1)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="result-card">
                <h3>Concept Scores</h3>
                <div className="scores-list">
                  {result.concept_scores.map((cs, idx) => (
                    <div key={idx} className="score-item">
                      <span className="score-label">
                        {cs.topic} - {cs.concept}
                      </span>
                      <span className="score-value">{cs.sqi.toFixed(1)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="result-card ranked-concepts">
              <h3>Ranked Concepts for Summary Customizer</h3>
              <div className="ranked-list">
                {result.ranked_concepts_for_summary.map((rc, idx) => (
                  <div key={idx} className="ranked-item">
                    <div className="ranked-header">
                      <span className="rank-number">#{idx + 1}</span>
                      <span className="rank-concept">
                        {rc.topic} - {rc.concept}
                      </span>
                      <span className="rank-weight">Weight: {rc.weight.toFixed(2)}</span>
                    </div>
                    <div className="rank-reasons">
                      <strong>Reasons:</strong> {rc.reasons.join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="result-card metadata">
              <h3>Metadata</h3>
              <pre>{JSON.stringify(result.metadata, null, 2)}</pre>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}

export default AdminConsole;

