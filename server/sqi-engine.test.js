
import { calculateSQI } from './sqi-engine.js';

function runTests() {
  const tests = [];
  let passed = 0;
  let failed = 0;

  function test(name, fn) {
    tests.push({ name, fn });
  }

  function expect(actual) {
    return {
      toBe(expected) {
        if (actual !== expected) {
          throw new Error(`Expected ${expected}, got ${actual}`);
        }
      },
      toBeCloseTo(expected, precision = 2) {
        const diff = Math.abs(actual - expected);
        const threshold = Math.pow(10, -precision) / 2;
        if (diff > threshold) {
          throw new Error(`Expected ${expected} (±${threshold}), got ${actual}`);
        }
      },
      toBeGreaterThan(expected) {
        if (actual <= expected) {
          throw new Error(`Expected > ${expected}, got ${actual}`);
        }
      },
      toBeLessThan(expected) {
        if (actual >= expected) {
          throw new Error(`Expected < ${expected}, got ${actual}`);
        }
      },
      toBeGreaterThanOrEqual(expected) {
        if (actual < expected) {
          throw new Error(`Expected >= ${expected}, got ${actual}`);
        }
      }
    };
  }

  test('should calculate SQI for correct answers', () => {
    const studentData = {
      student_id: 'S001',
      attempts: [
        {
          topic: 'Test Topic',
          concept: 'Test Concept',
          importance: 'A',
          difficulty: 'M',
          type: 'Theory',
          case_based: false,
          correct: true,
          marks: 2,
          neg_marks: 0.5,
          expected_time_sec: 90,
          time_spent_sec: 90,
          marked_review: false,
          revisits: 0
        }
      ]
    };

    const result = calculateSQI(studentData);
    expect(result.overall_sqi).toBeGreaterThan(0);
    expect(result.student_id).toBe('S001');
    expect(result.topic_scores.length).toBe(1);
    expect(result.concept_scores.length).toBe(1);
  });

  test('should apply penalty for wrong answers', () => {
    const studentData = {
      student_id: 'S002',
      attempts: [
        {
          topic: 'Test Topic',
          concept: 'Test Concept',
          importance: 'A',
          difficulty: 'M',
          type: 'Theory',
          case_based: false,
          correct: false,
          marks: 2,
          neg_marks: 0.5,
          expected_time_sec: 90,
          time_spent_sec: 90,
          marked_review: false,
          revisits: 0
        }
      ]
    };

    const result = calculateSQI(studentData);
    expect(result.overall_sqi).toBeLessThan(50);
  });

  test('should apply importance weights correctly', () => {
    const studentDataA = {
      student_id: 'S003',
      attempts: [
        {
          topic: 'Test',
          concept: 'Test',
          importance: 'A',
          difficulty: 'M',
          type: 'Theory',
          case_based: false,
          correct: true,
          marks: 2,
          neg_marks: 0.5,
          expected_time_sec: 90,
          time_spent_sec: 90,
          marked_review: false,
          revisits: 0
        }
      ]
    };

    const studentDataC = {
      student_id: 'S004',
      attempts: [
        {
          topic: 'Test',
          concept: 'Test',
          importance: 'C',
          difficulty: 'M',
          type: 'Theory',
          case_based: false,
          correct: true,
          marks: 2,
          neg_marks: 0.5,
          expected_time_sec: 90,
          time_spent_sec: 90,
          marked_review: false,
          revisits: 0
        }
      ]
    };

    const resultA = calculateSQI(studentDataA);
    const resultC = calculateSQI(studentDataC);
    expect(resultA.overall_sqi).toBeGreaterThan(resultC.overall_sqi);
  });

  test('should handle multiple topics and concepts', () => {
    const studentData = {
      student_id: 'S005',
      attempts: [
        {
          topic: 'Topic 1',
          concept: 'Concept 1',
          importance: 'A',
          difficulty: 'M',
          type: 'Theory',
          case_based: false,
          correct: true,
          marks: 2,
          neg_marks: 0.5,
          expected_time_sec: 90,
          time_spent_sec: 90,
          marked_review: false,
          revisits: 0
        },
        {
          topic: 'Topic 2',
          concept: 'Concept 2',
          importance: 'B',
          difficulty: 'H',
          type: 'Practical',
          case_based: true,
          correct: true,
          marks: 3,
          neg_marks: 0.75,
          expected_time_sec: 120,
          time_spent_sec: 110,
          marked_review: false,
          revisits: 0
        }
      ]
    };

    const result = calculateSQI(studentData);
    expect(result.topic_scores.length).toBe(2);
    expect(result.concept_scores.length).toBe(2);
    expect(result.ranked_concepts_for_summary.length).toBe(2);
  });

  test('should rank concepts by weight', () => {
    const studentData = {
      student_id: 'S006',
      attempts: [
        {
          topic: 'Topic 1',
          concept: 'Concept 1',
          importance: 'C',
          difficulty: 'E',
          type: 'Theory',
          case_based: false,
          correct: true,
          marks: 1,
          neg_marks: 0.25,
          expected_time_sec: 60,
          time_spent_sec: 50,
          marked_review: false,
          revisits: 0
        },
        {
          topic: 'Topic 2',
          concept: 'Concept 2',
          importance: 'A',
          difficulty: 'H',
          type: 'Practical',
          case_based: false,
          correct: false,
          marks: 3,
          neg_marks: 0.75,
          expected_time_sec: 150,
          time_spent_sec: 200,
          marked_review: true,
          revisits: 0
        }
      ]
    };

    const result = calculateSQI(studentData);
    const ranked = result.ranked_concepts_for_summary;
    
    if (ranked.length >= 2 && ranked[0].weight < ranked[1].weight) {
      throw new Error(`Expected first concept weight (${ranked[0].weight}) >= second (${ranked[1].weight})`);
    }
  });

  console.log('Running SQI Engine Tests...\n');
  
  for (const { name, fn } of tests) {
    try {
      fn();
      console.log(`✓ ${name}`);
      passed++;
    } catch (error) {
      console.error(`✗ ${name}`);
      console.error(`  ${error.message}`);
      failed++;
    }
  }

  console.log(`\nTests: ${passed} passed, ${failed} failed`);
  process.exit(failed > 0 ? 1 : 0);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  runTests();
}

