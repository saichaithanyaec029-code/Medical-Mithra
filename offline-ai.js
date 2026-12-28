/* Medical Mithra Offline AI v3: bilingual intake with answer slots; not a diagnostic or prescribing system. */
(function(){
"use strict";
const urgent=[
{re:/chest pain|chest tight|గుండె నొప్పి|ఛాతి నొప్పి|can't breathe|cannot breathe|శ్వాస తీసుకోలేను|ఊపిరి ఆడటం లేదు/i,te:"ఇది అత్యవసర లక్షణం కావచ్చు. వెంటనే 112కు కాల్ చేయండి లేదా సమీప ఆసుపత్రికి వెళ్లండి. ఒంటరిగా ఉండకండి.",en:"This may be an emergency. Call 112 or go to the nearest emergency department now. Do not stay alone."},
{re:/unconscious|మూర్ఛ|seizure|fits|heavy bleeding|రక్తస్రావం ఆగడం లేదు|stroke|మాట్లాడలేక/i,te:"ఇది అత్యవసర పరిస్థితి కావచ్చు. వెంటనే 112కు కాల్ చేసి వైద్య సహాయం పొందండి.",en:"This may be an emergency. Call 112 and seek emergency medical help immediately."}
];
const topics=[
{id:"fever",re:/జ్వరం|fever|temperature/i,te:"జ్వరం ఎప్పటి నుంచి ఉంది? ఉష్ణోగ్రత కొలిచారా?",en:"How long have you had the fever? Have you measured your temperature?"},
{id:"headache",re:/తలనొప్పి|తల నొప్పి|తల చాలా నొప్పి|తల నొప్పిగా|తల పగిలిపోతున్నట్టు|తల పగిలినట్టు|తల బరువుగా|నా తల|headache|my head hurts|head hurts/i,te:"తలనొప్పి ఎప్పటి నుంచి ఉంది? ఒక్కసారిగా చాలా తీవ్రంగా మొదలైందా?",en:"How long have you had the headache? Did it start suddenly and severely?"},
{id:"cold",re:/జలుబు|ముక్కు కార|ముక్కు దిబ్బడ|runny nose|blocked nose|cold/i,te:"జలుబు ఎప్పటి నుంచి ఉంది? జ్వరం లేదా శ్వాస ఇబ్బంది కూడా ఉందా?",en:"How long have you had these cold symptoms? Do you also have fever or breathing difficulty?"},
{id:"cough",re:/దగ్గు|cough/i,te:"దగ్గు ఎప్పటి నుంచి ఉంది? రక్తం వస్తుందా లేదా శ్వాస ఇబ్బంది ఉందా?",en:"How long have you had the cough? Is there blood, or any difficulty breathing?"},
{id:"stomach",re:/కడుపు నొప్పి|కడుపులో నొప్పి|stomach pain|abdominal pain|కడుపులో మంట|acidity|గుండెల్లో మంట/i,te:"నొప్పి ఎక్కడ ఉంది? ఎంత తీవ్రంగా ఉంది? వాంతులు ఉన్నాయా?",en:"Where is the pain, how severe is it, and are you vomiting?"},
{id:"vomit",re:/వాంతి|వాంతులు|vomit|vomiting|nausea/i,te:"ఎన్ని సార్లు వాంతులు అయ్యాయి? నీళ్లు తాగి ఉంచుకోగలుగుతున్నారా?",en:"How many times have you vomited? Can you keep fluids down?"},
{id:"diarrhea",re:/విరేచనాలు|loose motions|diarrhea|diarrhoea/i,te:"ఈ రోజు ఎన్ని సార్లు విరేచనాలు అయ్యాయి? మలంలో రక్తం ఉందా?",en:"How many episodes have you had today? Is there blood in the stool?"}
];
const fresh=()=>({language:"te",topic:null,turns:0,details:{age:null,duration:null,otherSymptoms:null,conditions:null,allergies:null}});
let state=fresh();
const has=(s,re)=>re.test(s);
function extract(s){
 const d=state.details;
 let m=s.match(/\b(?:age\s*(?:is)?\s*)?(\d{1,3})\s*(?:years?\s*old|yrs?\s*old|years?|yrs?)\b/i)||s.match(/వయస్సు\s*(\d{1,3})/);
 if(m&&+m[1]>0&&+m[1]<120)d.age=+m[1];
 m=s.match(/\b(\d+)\s*(minutes?|mins?|hours?|hrs?|days?|weeks?)\b/i)||s.match(/(\d+)\s*(నిమిషాలు|నిమిషాల|గంటలు|గంటల|రోజులు|రోజుల|వారాలు|వారాల)/);
 if(m)d.duration=m[0];
 else if(has(s,/ఒక గంట|ఒకరోజు|ఒక రోజు|one hour|an hour/i))d.duration=s;
 else if(has(s,/రెండు గంట|మూడు గంట|నాలుగు గంట|ఐదు గంట|ఆరు గంట|ఏడు గంట|ఎనిమిది గంట|తొమ్మిది గంట|పది గంట|two hours|three hours|four hours|five hours/i))d.duration=s;
 else if(has(s,/కొన్ని గంటలు|కొన్ని గంటల|గంట క్రితం|గంటల క్రితం|since this morning|since yesterday/i))d.duration=s;
 if(has(s,/నీరసం|దద్దుర్లు|తల తిరగ|weakness|rash|dizz|vomit|వాంతి|జ్వరం|fever/i))d.otherSymptoms=s;
 if(has(s,/అలర్జీ లేదు|అలర్జీలు లేవు|no allergies|no known allergies/i))d.allergies="none";
 else if(has(s,/అలర్జీ|allerg/i))d.allergies=s;
 if(has(s,/దీర్ఘకాలిక|షుగర్|మధుమేహం|బీపీ|asthma|diabetes|blood pressure|chronic|లేవు|లేదు|none/i))d.conditions=s;
}
function reply(input,lang){
 const s=String(input||"").trim();
 if(!s)return {reply:lang==="en"?"Please describe what is troubling you.":"మీకు ఉన్న సమస్యను చెప్పండి.",urgent:false};
 state.language=lang==="en"?"en":(/[అ-హ]/.test(s)?"te":state.language);
 const e=urgent.find(x=>x.re.test(s));if(e)return {reply:state.language==="en"?e.en:e.te,urgent:true};
 const t=topics.find(x=>x.re.test(s));
 if(t){state.topic=t.id;state.turns=1;state.details=fresh().details;extract(s);return {reply:state.language==="en"?t.en:t.te,urgent:false};}
 if(state.topic){
  extract(s);state.turns++;
  const d=state.details, en=state.language==="en";
  if(!d.duration&&state.turns<=2)return {reply:en?"How long has this been happening?":"ఇది ఎప్పటి నుంచి ఉంది?",urgent:false};
  if(!d.otherSymptoms)return {reply:en?"Do you have any other symptoms, such as weakness, rash, dizziness, or pain elsewhere?":"ఇంకా నీరసం, దద్దుర్లు, తల తిరగడం లేదా వేరే చోట నొప్పి ఉన్నాయా?",urgent:false};
  if(!d.age)return {reply:en?"What is your age?":"మీ వయస్సు ఎంత?",urgent:false};
  if(!d.conditions||!d.allergies)return {reply:en?"Do you have any long-term health conditions or medicine allergies? Please say 'none' if you have none.":"దీర్ఘకాలిక ఆరోగ్య సమస్యలు లేదా మందుల అలర్జీలు ఏమైనా ఉన్నాయా? లేకపోతే 'లేవు' అని చెప్పండి.",urgent:false};
  return {reply:en?"Thanks. I have recorded the details you provided in this conversation. I cannot diagnose or choose/dispense medicines. A qualified clinician must review your symptoms, age, conditions and allergies before any treatment. Seek urgent care if symptoms are severe or worsening.":"ధన్యవాదాలు. మీరు చెప్పిన వివరాలను ఈ సంభాషణలో గుర్తుంచుకున్నాను. నేను వ్యాధిని నిర్ధారించలేను లేదా మందులను ఎంచుకొని ఇవ్వలేను. చికిత్సకు ముందు వైద్య నిపుణుడు మీ లక్షణాలు, వయస్సు, ఆరోగ్య సమస్యలు, అలర్జీలను పరిశీలించాలి. లక్షణాలు తీవ్రమైతే లేదా పెరుగుతుంటే వెంటనే వైద్య సహాయం పొందండి.",urgent:false,details:Object.assign({},d)};
 }
 return {reply:state.language==="en"?"I'm listening. Describe your problem in your own words, when it started, and how it feels.":"నేను వింటున్నాను. మీ సమస్యను మీ మాటల్లో వివరించండి. ఎప్పటి నుంచి ఉంది, ఎలా అనిపిస్తోంది చెప్పండి.",urgent:false};
}
window.MedicalMithraAI={respond:reply,reset:function(){state=fresh();},getState:function(){return JSON.parse(JSON.stringify(state));}};
})();