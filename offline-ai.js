/* Medical Mithra Offline AI v6
 * Conversational symptom intake + safety triage.
 * This is decision support, not a diagnostic or prescribing system.
 */
(function () {
  "use strict";

  const urgentRules = [
    {
      re: /chest pain|chest pressure|గుండె నొప్పి|ఛాతి నొప్పి|శ్వాస తీసుకోలేను|ఊపిరి ఆడటం లేదు|can't breathe|cannot breathe|severe breathing|blue lips|స్పృహ తప్ప|unconscious|మూర్ఛ|seizure|fits|heavy bleeding|రక్తస్రావం ఆగడం లేదు|stroke|ముఖం వంకర|మాట తడబడ|ఒక వైపు బలహీనత|severe allergic reaction|throat swelling|గొంతు వాపు/i,
      te: "ఇది అత్యవసర పరిస్థితి కావచ్చు. వెంటనే 112కు కాల్ చేయండి లేదా సమీప అత్యవసర విభాగానికి వెళ్లండి. స్వయంగా వాహనం నడపవద్దు.",
      en: "This may be an emergency. Call 112 or go to the nearest emergency department now. Do not drive yourself."
    },
    {
      re: /worst headache|sudden severe headache|జీవితంలో ఎప్పుడూ లేనంత తలనొప్పి|ఒక్కసారిగా.*తీవ్ర.*తలనొప్పి|తల ఒక్కసారిగా పగిలినట్టు/i,
      te: "ఒక్కసారిగా వచ్చిన అత్యంత తీవ్రమైన తలనొప్పి ప్రమాద సూచన కావచ్చు. ఇప్పుడే అత్యవసర వైద్య పరీక్ష చేయించుకోండి.",
      en: "A sudden, extremely severe headache can be a warning sign. Seek emergency medical assessment now."
    }
  ];

  const topics = [
    { id:"headache", re:/తలనొప్పి|తల నొప్పి|తల నొప్పిగా|తల పగిలిపోతున్నట్టు|తల పగిలినట్టు|తల బరువుగా|నా తల.*(నొప్పి|పగిలి|బరువు)|headache|my head hurts|head hurts|pain in my head/i,
      te:"తలనొప్పి ఎప్పటి నుంచి ఉంది? ఒక్కసారిగా చాలా తీవ్రంగా మొదలైందా?", en:"How long have you had the headache? Did it start suddenly and severely?" },
    { id:"fever", re:/జ్వరం|ఒళ్ళు వేడిగా|శరీరం వేడిగా|fever|high temperature/i,
      te:"జ్వరం ఎప్పటి నుంచి ఉంది? ఉష్ణోగ్రత కొలిచారా?", en:"How long have you had the fever? Have you measured your temperature?" },
    { id:"cold", re:/జలుబు|ముక్కు కార|ముక్కు దిబ్బడ|తుమ్ములు|runny nose|blocked nose|common cold/i,
      te:"జలుబు ఎప్పటి నుంచి ఉంది? జ్వరం లేదా శ్వాస ఇబ్బంది కూడా ఉందా?", en:"How long have you had these cold symptoms? Do you also have fever or breathing difficulty?" },
    { id:"cough", re:/దగ్గు|దగ్గుతున్న|cough|coughing/i,
      te:"దగ్గు ఎప్పటి నుంచి ఉంది? రక్తం వస్తుందా లేదా శ్వాస ఇబ్బంది ఉందా?", en:"How long have you had the cough? Is there blood, or any difficulty breathing?" },
    { id:"stomach", re:/కడుపు నొప్పి|కడుపులో నొప్పి|పొట్ట నొప్పి|పొట్టలో నొప్పి|కడుపులో మంట|గుండెల్లో మంట|stomach pain|abdominal pain|belly ache|acidity|heartburn/i,
      te:"నొప్పి ఎక్కడ ఉంది? ఎంత తీవ్రంగా ఉంది (0 నుంచి 10 వరకు)?", en:"Where is the pain, and how severe is it on a scale from 0 to 10?" },
    { id:"vomit", re:/వాంతి|వాంతులు|వాంతి వస్త|వికారం|vomit|vomiting|nausea/i,
      te:"ఎన్ని సార్లు వాంతులు అయ్యాయి? నీళ్లు తాగి ఉంచుకోగలుగుతున్నారా?", en:"How many times have you vomited? Can you keep fluids down?" },
    { id:"diarrhea", re:/విరేచనాలు|లూజ్ మోషన్స్|loose motions|diarrhea|diarrhoea/i,
      te:"ఈ రోజు ఎన్ని సార్లు విరేచనాలు అయ్యాయి? మలంలో రక్తం ఉందా?", en:"How many episodes have you had today? Is there blood in the stool?" }
  ];

  const blankDetails = () => ({
    chiefComplaint:null, age:null, duration:null, onset:null, severity:null,
    otherSymptoms:null, conditions:null, allergies:null, medicines:null
  });
  const blankState = () => ({
    language:"te", topic:null, pending:null, completed:false,
    details:blankDetails(), urgency:"incomplete"
  });
  let state = blankState();

  const isNone = s => /లేవు|లేదు|ఏమీ లేదు|ఏమీ లేవు|ఏమి లేదు|ఏమి లేవు|సమస్య లేదు|no symptoms|no allergies|no medical conditions|no medicines|none|nothing|not taking/i.test(s);

  function extractAge(s, allowBare) {
    const m = s.match(/(?:నా\s*)?(?:వయస్సు|వయసు)\s*(\d{1,3})|\b(?:i am|i'm|age is|aged)\s*(\d{1,3})\b|\b(\d{1,3})\s*(?:years? old|yrs? old|years? of age|years?)\b/i);
    let n = m ? Number(m[1] || m[2] || m[3]) : NaN;
    const durationWords = /\b(?:minutes?|mins?|hours?|hrs?|days?|weeks?|months?)\b|నిమిష|గంట|రోజు|వారం|నెల/i.test(s);
    if (!(n > 0 && n < 120) && allowBare && !durationWords && /^\s*\d{1,3}\s*$/.test(s)) n = Number(s.trim());
    const ageContext = /age|years? old|years? of age|aged|i am|i'm|వయస్సు|వయసు/i.test(s) || (allowBare && !durationWords);
    if (!(n > 0 && n < 120) && ageContext) {
      const words = {one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
      const w = s.toLowerCase().match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[- ]?(one|two|three|four|five|six|seven|eight|nine))?\b/);
      if (w) n = words[w[1]] + (w[2] ? words[w[2]] : 0);
      else {
        const te = s.match(/(ఇరవై|ముప్పై|నలభై|యాభై|అరవై|డెబ్బై|ఎనభై|తొంభై|పది|పదకొండు|పన్నెండు|పదమూడు|పద్నాలుగు|పదిహేను|పదహారు|పదిహేడు|పద్దెనిమిది|పంతొమ్మిది)(?:\s*(ఒకటి|రెండు|మూడు|నాలుగు|ఐదు|ఆరు|ఏడు|ఎనిమిది|తొమ్మిది))?/);
        if (te) {
          const tens = {"ఇరవై":20,"ముప్పై":30,"నలభై":40,"యాభై":50,"అరవై":60,"డెబ్బై":70,"ఎనభై":80,"తొంభై":90,"పది":10,"పదకొండు":11,"పన్నెండు":12,"పదమూడు":13,"పద్నాలుగు":14,"పదిహేను":15,"పదహారు":16,"పదిహేడు":17,"పద్దెనిమిది":18,"పంతొమ్మిది":19};
          const units = {"ఒకటి":1,"రెండు":2,"మూడు":3,"నాలుగు":4,"ఐదు":5,"ఆరు":6,"ఏడు":7,"ఎనిమిది":8,"తొమ్మిది":9};
          n = tens[te[1]] + (te[2] ? units[te[2]] : 0);
        }
      }
    }
    return n > 0 && n < 120 ? n : null;
  }

  function extractDuration(s) {
    const m = s.match(/\b\d+\s*(?:minutes?|mins?|hours?|hrs?|days?|weeks?|months?)\b/i) ||
      s.match(/\d+\s*(?:నిమిషాలు|నిమిషాల|గంటలు|గంటల|రోజులు|రోజుల|వారాలు|వారాల|నెలలు|నెలల)/);
    if (m) return m[0];
    if (/ఒక గంట|గంట క్రితం|గంట నుంచి|గంటల నుంచి|రెండు గంట|మూడు గంట|నాలుగు గంట|ఐదు గంట|ఆరు గంట|ఏడు గంట|ఎనిమిది గంట|తొమ్మిది గంట|పది గంట|కొన్ని గంట|ఈ ఉదయం నుంచి|నిన్నటి నుంచి|one hour|an hour|two hours|three hours|since morning|since yesterday/i.test(s)) return s;
    return null;
  }

  function yesAnswer(s) {
    return /అవును|ఉంది|ఉన్నాయి|yes|yeah|yep|sudden|ఒక్కసారిగా/i.test(s);
  }

  function answerPending(s) {
    const d = state.details;
    const p = state.pending;
    if (p === "duration") { d.duration = extractDuration(s) || s; state.pending = "onset"; return; }
    if (p === "onset") { d.onset = yesAnswer(s) ? "sudden" : "not sudden"; state.pending = null; return; }
    if (p === "severity") { d.severity = s; state.pending = null; return; }
    if (p === "otherSymptoms") { d.otherSymptoms = isNone(s) ? "none" : s; state.pending = null; return; }
    if (p === "age") { d.age = extractAge(s, true); if (d.age !== null) state.pending = null; return; }
    if (p === "conditions") { d.conditions = isNone(s) ? "none" : s; state.pending = null; return; }
    if (p === "allergies") { d.allergies = isNone(s) ? "none" : s; state.pending = null; return; }
    if (p === "medicines") { d.medicines = isNone(s) ? "none" : s; state.pending = null; return; }
  }

  function summaryText(en) {
    const d = state.details;
    const labels = en
      ? ["Main concern: ","Duration: ","Sudden onset: ","Severity: ","Other symptoms: ","Age: ","Long-term conditions: ","Medicine allergies: ","Current medicines: "]
      : ["ప్రధాన సమస్య: ","ఎప్పటి నుంచి: ","ఒక్కసారిగా మొదలైందా: ","తీవ్రత: ","ఇతర లక్షణాలు: ","వయస్సు: ","దీర్ఘకాలిక సమస్యలు: ","మందుల అలర్జీలు: ","ప్రస్తుతం వాడుతున్న మందులు: "];
    const values = [d.chiefComplaint || state.topic || "-",d.duration || "-",d.onset || "-",d.severity || "-",d.otherSymptoms || "-",d.age === null ? "-" : String(d.age),d.conditions || "-",d.allergies || "-",d.medicines || "-"];
    return labels.map((label,i)=>label+values[i]).join("\n");
  }

  function next() {
    const en = state.language === "en";
    const d = state.details;
    if (!d.duration) { state.pending = "duration"; return en ? "When did this start? For example, two hours or three days ago." : "ఇది ఎప్పటి నుంచి ఉంది? ఉదాహరణకు రెండు గంటల నుంచి లేదా మూడు రోజుల నుంచి."; }
    if (d.onset === null) { state.pending = "onset"; return en ? "Did it begin suddenly and become severe? Please answer yes or no." : "ఇది ఒక్కసారిగా మొదలై చాలా తీవ్రంగా మారిందా? అవును లేదా కాదు అని చెప్పండి."; }
    if (state.topic === "stomach" && d.severity === null) { state.pending = "severity"; return en ? "How severe is the pain from 0 to 10?" : "నొప్పి 0 నుంచి 10 వరకు ఎంత తీవ్రంగా ఉంది?"; }
    if (d.otherSymptoms === null) { state.pending = "otherSymptoms"; return en ? "Do you have any other symptoms? Say none if not." : "ఇంకా ఏవైనా లక్షణాలు ఉన్నాయా? లేకపోతే లేవు అని చెప్పండి."; }
    if (d.age === null) { state.pending = "age"; return en ? "What is your age in years?" : "మీ వయస్సు ఎంత?"; }
    if (d.conditions === null) { state.pending = "conditions"; return en ? "Do you have long-term health conditions such as diabetes, asthma or high blood pressure? Say none if not." : "షుగర్, బీపీ, ఆస్తమా వంటి దీర్ఘకాలిక ఆరోగ్య సమస్యలు ఉన్నాయా? లేకపోతే లేవు అని చెప్పండి."; }
    if (d.allergies === null) { state.pending = "allergies"; return en ? "Do you have any medicine allergies? Say none if not." : "ఏవైనా మందుల అలర్జీలు ఉన్నాయా? లేకపోతే లేవు అని చెప్పండి."; }
    if (d.medicines === null) { state.pending = "medicines"; return en ? "Are you currently taking any medicines? Say none if not." : "ప్రస్తుతం ఏవైనా మందులు వాడుతున్నారా? లేకపోతే లేవు అని చెప్పండి."; }

    state.pending = null;
    state.completed = true;
    state.urgency = "review";
    const intro = en
      ? "I have completed the symptom intake. This is a symptom summary, not a diagnosis. A clinician should review it before treatment or medicine selection."
      : "లక్షణాల వివరాల సేకరణ పూర్తయింది. ఇది లక్షణాల సారాంశం మాత్రమే, వ్యాధి నిర్ధారణ కాదు. చికిత్స లేదా మందుల ఎంపికకు ముందు వైద్య నిపుణుడు పరిశీలించాలి.";
    const safety = en
      ? "Do not start, stop or change a medicine based only on this chat. If symptoms become severe, sudden or rapidly worse, seek urgent medical care."
      : "ఈ చాట్ ఆధారంగా మాత్రమే మందులు ప్రారంభించవద్దు, ఆపవద్దు లేదా మోతాదు మార్చవద్దు. లక్షణాలు తీవ్రమైతే, అకస్మాత్తుగా వస్తే లేదా వేగంగా పెరిగితే వెంటనే వైద్య సహాయం పొందండి.";
    return intro + "\n\n" + summaryText(en) + "\n\n" + safety;
  }

  function result(reply, urgentFlag) {
    const en = state.language === "en";
    return {
      reply:reply,
      urgent:!!urgentFlag,
      completed:!!state.completed,
      topic:state.topic,
      details:Object.assign({},state.details),
      assessment:state.completed ? {
        urgency:state.urgency,
        summary:summaryText(en),
        medicineSelection:"not_performed",
        note:en ? "No medicine is prescribed or selected by this prototype." : "ఈ ప్రోటోటైప్ మందును సూచించదు లేదా స్వయంగా ఎంపిక చేయదు."
      } : null
    };
  }

  function respond(input, lang) {
    const s = String(input || "").trim();
    if (!s) return result(state.language === "en" ? "Please describe what you are feeling." : "మీకు ఏమి ఇబ్బందిగా ఉందో మీ మాటల్లో చెప్పండి.", false);

    state.language = lang === "en" ? "en" : (/[అ-హ]/.test(s) ? "te" : state.language);
    const en = state.language === "en";
    const emergency = urgentRules.find(x => x.re.test(s));
    if (emergency) { state.urgency = "emergency"; return result(en ? emergency.en : emergency.te, true); }

    if (state.completed) {
      const newTopic = topics.find(x => x.re.test(s));
      if (newTopic || /నొప్పి|మంట|దురద|దద్దుర్లు|వాపు|తల తిరుగు|బలహీనత|అలసట|pain|ache|itch|rash|swelling|dizzy|weakness|fatigue|bleeding|urine|stool|eye|ear|tooth|back|joint|throat|skin|chills|burning|period|menstrual/i.test(s)) {
        state = blankState();
        state.language = en ? "en" : "te";
        state.topic = newTopic ? newTopic.id : "other";
        state.details.chiefComplaint = s;
        return result(newTopic ? (en ? newTopic.en : newTopic.te) : (en ? "Please tell me when this symptom started." : "ఈ లక్షణం ఎప్పటి నుంచి ఉందో చెప్పండి."), false);
      }
      return result(en ? "This symptom intake is complete. Describe a new symptom to start another assessment." : "ఈ లక్షణాల వివరాల సేకరణ పూర్తయింది. మరో సమస్య ఉంటే దాన్ని వివరించండి.", false);
    }

    if (!state.topic) {
      const topic = topics.find(x => x.re.test(s));
      if (topic) {
        state.topic = topic.id;
        state.details.chiefComplaint = s;
        const statedDuration = extractDuration(s);
        if (statedDuration) state.details.duration = statedDuration;
        return result(next(), false);
      }
      if (/నొప్పి|నొప్పిగా|మంట|దురద|దద్దుర్లు|వాపు|తల తిరుగు|తలతిరుగు|బలహీనత|నీరుగార|అలసట|రక్తం|మూత్రం|మలంలో|కంటి|చెవి|పంటి|పళ్ళు|వెన్ను|నడుము|కీళ్ల|గొంతు|చర్మం|శరీరం|చలి|వణుకు|ఆకలి|నిద్ర|pain|ache|itch|rash|swelling|dizzy|dizziness|weakness|fatigue|tired|bleeding|urine|urinary|stool|eye|ear|tooth|teeth|back|joint|throat|skin|body|chills|shivering|appetite|sleep|burning|discharge|period|menstrual|breast|lump|sore|ulcer|cramp/i.test(s)) {
        state.topic = "other";
        state.details.chiefComplaint = s;
        const statedDuration = extractDuration(s);
        if (statedDuration) state.details.duration = statedDuration;
        return result(next(), false);
      }
      return result(en ? "Please describe the symptom in your own words, including which part of the body is affected." : "మీకు ఉన్న లక్షణాన్ని మీ మాటల్లో వివరించండి. శరీరంలో ఏ భాగంలో ఇబ్బంది ఉందో కూడా చెప్పండి.", false);
    }

    const age = extractAge(s, state.pending === "age");
    if (age !== null) {
      state.details.age = age;
      if (state.pending === "age") state.pending = null;
    } else {
      answerPending(s);
    }

    if (state.pending === "age" && state.details.age === null) {
      return result(en ? "Please tell me your age in years, for example: 20 years." : "దయచేసి మీ వయస్సును సంవత్సరాల్లో చెప్పండి. ఉదాహరణ: 20 సంవత్సరాలు.", false);
    }
    if (state.details.onset === "sudden" && state.topic === "headache") {
      state.urgency = "emergency";
      state.completed = true;
      const msg = en ? "A sudden severe headache can be an emergency warning sign. Seek emergency medical assessment now. Do not wait for this chat to finish." : "ఒక్కసారిగా వచ్చిన తీవ్రమైన తలనొప్పి అత్యవసర ప్రమాద సూచన కావచ్చు. ఇప్పుడే అత్యవసర వైద్య పరీక్ష చేయించుకోండి. ఈ చాట్ పూర్తయ్యే వరకు వేచి ఉండవద్దు.";
      return result(msg, true);
    }
    return result(next(), false);
  }

  window.MedicalMithraAI = {
    respond:respond,
    reset:function () { state = blankState(); },
    getState:function () { return JSON.parse(JSON.stringify(state)); }
  };
})();