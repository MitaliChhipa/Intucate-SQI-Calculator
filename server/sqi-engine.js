
const IMPORTANCE_WEIGHTS = {
  'A': 1.0,
  'B': 0.7,
  'C': 0.5
};

const DIFFICULTY_WEIGHTS = {
  'E': 0.6,
  'M': 1.0,
  'H': 1.4
};

const TYPE_WEIGHTS = {
  'Practical': 1.1,
  'Theory': 1.0
};

/**
 * Calculate base score for a question
 */
function calculateBaseScore(attempt) {
  if (attempt.correct) {
    return attempt.marks || 0;
  } else {
    return -(attempt.neg_marks || 0);
  }
}


function applyBehaviorAdjustments(weightedScore, attempt) {
  let adjusted = weightedScore;
  const expectedTime = attempt.expected_time_sec || 0;
  const timeSpent = attempt.time_spent_sec || 0;
  const timeRatio = expectedTime > 0 ? timeSpent / expectedTime : 1;


  if (timeRatio > 2.0) {
    adjusted *= 0.8; 
  } else if (timeRatio > 1.5) {
    adjusted *= 0.9; 
  }


  if (attempt.marked_review && !attempt.correct) {
    adjusted *= 0.9;
  }


  if (attempt.revisits > 0 && attempt.correct) {
    adjusted += 0.2 * (attempt.marks || 0);
  }

  return adjusted;
}

function calculateWeightedScore(attempt) {
  const base = calculateBaseScore(attempt);
  
  const importanceWeight = IMPORTANCE_WEIGHTS[attempt.importance] || 1.0;
  const difficultyWeight = DIFFICULTY_WEIGHTS[attempt.difficulty] || 1.0;
  const typeWeight = TYPE_WEIGHTS[attempt.type] || 1.0;
  
  let weighted = base * importanceWeight * difficultyWeight * typeWeight;
  
  weighted = applyBehaviorAdjustments(weighted, attempt);
  
  return {
    weighted,
    base,
    importanceWeight,
    difficultyWeight,
    typeWeight
  };
}

function calculateMaxPossible(attempts) {
  return attempts.reduce((max, attempt) => {
    const importanceWeight = IMPORTANCE_WEIGHTS[attempt.importance] || 1.0;
    const difficultyWeight = DIFFICULTY_WEIGHTS[attempt.difficulty] || 1.0;
    const typeWeight = TYPE_WEIGHTS[attempt.type] || 1.0;
    const maxForQuestion = (attempt.marks || 0) * importanceWeight * difficultyWeight * typeWeight;
    return max + maxForQuestion;
  }, 0);
}

function calculateGroupSQI(attempts, allAttempts) {
  if (attempts.length === 0) return 0;
  
  const sumWeighted = attempts.reduce((sum, attempt) => {
    const { weighted } = calculateWeightedScore(attempt);
    return sum + weighted;
  }, 0);
  
  const maxPossible = calculateMaxPossible(attempts);
  
  if (maxPossible === 0) return 0;
  
  const rawPct = (sumWeighted / maxPossible) * 100;
  return Math.max(0, Math.min(100, rawPct));
}

function calculateConceptWeight(conceptAttempts, conceptSQI, allAttempts) {
  const concept = conceptAttempts[0];
  
  const wrongAtLeastOnce = conceptAttempts.some(a => !a.correct) ? 1 : 0;
  const wrongScore = wrongAtLeastOnce * 0.4;
  
  const importanceWeight = IMPORTANCE_WEIGHTS[concept.importance] || 1.0;
  const importanceScore = importanceWeight * 0.25;
  
  const avgTimeRatio = conceptAttempts.reduce((sum, a) => {
    const ratio = a.expected_time_sec > 0 ? a.time_spent_sec / a.expected_time_sec : 1;
    return sum + ratio;
  }, 0) / conceptAttempts.length;
  
  let timeScore;
  if (avgTimeRatio < 0.8) {
    timeScore = 1.0;
  } else if (avgTimeRatio < 1.2) {
    timeScore = 0.7;
  } else {
    timeScore = 0.4;
  }
  timeScore *= 0.2;
  
  const diagnosticQuality = 1 - (conceptSQI / 100);
  const diagnosticScore = diagnosticQuality * 0.15;
  
  const totalWeight = wrongScore + importanceScore + timeScore + diagnosticScore;
  return Math.max(0, Math.min(1, totalWeight));
}

function generateReasons(conceptAttempts, conceptSQI) {
  const reasons = [];
  const concept = conceptAttempts[0];
  
  if (conceptAttempts.some(a => !a.correct)) {
    reasons.push('Wrong earlier');
  }
  
  if (concept.importance === 'A') {
    reasons.push('High importance (A)');
  } else if (concept.importance === 'B') {
    reasons.push('Medium importance (B)');
  }
  
  if (conceptSQI < 70) {
    reasons.push('Low diagnostic score');
  } else if (conceptSQI < 50) {
    reasons.push('Very low diagnostic score');
  }
  
  const avgTimeRatio = conceptAttempts.reduce((sum, a) => {
    const ratio = a.expected_time_sec > 0 ? a.time_spent_sec / a.expected_time_sec : 1;
    return sum + ratio;
  }, 0) / conceptAttempts.length;
  
  if (avgTimeRatio > 1.5) {
    reasons.push('Slow performance');
  }
  
  return reasons.length > 0 ? reasons : ['Standard review needed'];
}

export function calculateSQI(studentData, diagnosticPromptVersion = 'v1') {
  const { student_id, attempts } = studentData;
  
  if (!attempts || attempts.length === 0) {
    throw new Error('No attempts provided');
  }
  
  const overallSQI = calculateGroupSQI(attempts, attempts);
  
  const topicGroups = {};
  attempts.forEach(attempt => {
    const topic = attempt.topic || 'Unknown';
    if (!topicGroups[topic]) {
      topicGroups[topic] = [];
    }
    topicGroups[topic].push(attempt);
  });
  
  const topicScores = Object.entries(topicGroups).map(([topic, topicAttempts]) => ({
    topic,
    sqi: calculateGroupSQI(topicAttempts, attempts)
  }));
  
  const conceptGroups = {};
  attempts.forEach(attempt => {
    const topic = attempt.topic || 'Unknown';
    const concept = attempt.concept || 'Unknown';
    const key = `${topic}::${concept}`;
    if (!conceptGroups[key]) {
      conceptGroups[key] = [];
    }
    conceptGroups[key].push(attempt);
  });
  
  const conceptScores = Object.entries(conceptGroups).map(([key, conceptAttempts]) => {
    const [topic, concept] = key.split('::');
    return {
      topic,
      concept,
      sqi: calculateGroupSQI(conceptAttempts, attempts)
    };
  });
  
  const rankedConcepts = Object.entries(conceptGroups).map(([key, conceptAttempts]) => {
    const [topic, concept] = key.split('::');
    const conceptSQI = calculateGroupSQI(conceptAttempts, attempts);
    const weight = calculateConceptWeight(conceptAttempts, conceptSQI, attempts);
    const reasons = generateReasons(conceptAttempts, conceptSQI);
    
    return {
      topic,
      concept,
      weight,
      reasons
    };
  }).sort((a, b) => b.weight - a.weight);
  
  return {
    student_id,
    overall_sqi: Math.round(overallSQI * 10) / 10,
    topic_scores: topicScores.map(ts => ({
      ...ts,
      sqi: Math.round(ts.sqi * 10) / 10
    })),
    concept_scores: conceptScores.map(cs => ({
      ...cs,
      sqi: Math.round(cs.sqi * 10) / 10
    })),
    ranked_concepts_for_summary: rankedConcepts.map(rc => ({
      ...rc,
      weight: Math.round(rc.weight * 100) / 100
    })),
    metadata: {
      diagnostic_prompt_version: diagnosticPromptVersion,
      computed_at: new Date().toISOString(),
      engine: 'sqi-v0.1'
    }
  };
}

