
/*
  MEDICAL MITHRA
  Offline Telugu Medical Assistant
  Version 1.0
*/

const MedicalMithraAI = (() => {

  const questions = {
    headache: [
      "తలనొప్పి ఎప్పటి నుంచి ఉంది?",
      "నొప్పి చాలా తీవ్రంగా ఉందా?",
      "జ్వరం లేదా వాంతులు ఉన్నాయా?"
    ],
    fever: [
      "జ్వరం ఎప్పటి నుంచి ఉంది?",
      "దగ్గు లేదా జలుబు ఉన్నాయా?",
      "శ్వాస తీసుకోవడంలో ఇబ్బంది ఉందా?"
    ],
    cold: [
      "జలుబు ఎప్పటి నుంచి ఉంది?",
      "గొంతు నొప్పి ఉందా?",
      "జ్వరం కూడా ఉందా?"
    ],
    cough: [
      "దగ్గు ఎప్పటి నుంచి ఉంది?",
      "దగ్గుతో రక్తం వస్తుందా?",
      "శ్వాస తీసుకోవడంలో ఇబ్బంది ఉందా?"
    ],
    acidity: [
      "కడుపులో మంటగా ఉందా?",
      "భోజనం తర్వాత సమస్య ఎక్కువవుతుందా?",
      "తీవ్రమైన కడుపు నొప్పి ఉందా?"
    ]
  };

  const symptoms = {
    headache: ["తలనొప్పి", "తల నొప్పి", "headache"],
    fever: ["జ్వరం", "వేడి", "fever"],
    cold: ["జలుబు", "ముక్కు కారడం", "cold"],
    cough: ["దగ్గు", "cough"],
    acidity: ["అసిడిటీ", "కడుపులో మంట", "acidity"]
  };

  function detectSymptoms(message) {
    const text = message.toLowerCase();
    const found = [];

    for (const [key, words] of Object.entries(symptoms)) {
      if (words.some(word => text.includes(word))) {
        found.push(key);
      }
    }

    return found;
  }

  function analyze(message) {
    if (!message || !message.trim()) {
      return {
        reply: "దయచేసి మీ సమస్యను చెప్పండి.",
        symptoms: [],
        questions: []
      };
    }

    const found = detectSymptoms(message);

    if (found.length === 0) {
      return {
        reply: "మీ సమస్యను ఇంకొంచెం వివరంగా చెప్పగలరా?",
        symptoms: [],
        questions: []
      };
    }

    const nextQuestions = found.flatMap(
      key => questions[key] || []
    );

    return {
      reply:
        "మీరు చెప్పిన లక్షణాలను గుర్తించాను. " +
        "మరింత సమాచారం తెలుసుకుందాం.",
      symptoms: found,
      questions: nextQuestions
    };
  }

  return {
    analyze,
    detectSymptoms
  };

})();

window.MedicalMithraAI = MedicalMithraAI;
