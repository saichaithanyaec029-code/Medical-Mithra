/* Medical Mithra Offline AI v2: safe bilingual symptom-intake prototype. */
(function(){
"use strict";
const urgent=[
{re:/chest pain|chest tight|గుండె నొప్పి|ఛాతి నొప్పి|can't breathe|cannot breathe|శ్వాస తీసుకోలేను|ఊపిరి ఆడటం లేదు/i,te:"ఇది అత్యవసర లక్షణం కావచ్చు. వెంటనే 112కు కాల్ చేయండి లేదా సమీప ఆసుపత్రికి వెళ్లండి. ఒంటరిగా ఉండకండి.",en:"This may be an emergency. Call 112 or go to the nearest emergency department now. Do not stay alone."},
{re:/unconscious|మూర్ఛ|seizure|fits|heavy bleeding|రక్తస్రావం ఆగడం లేదు|stroke|మాట్లాడలేక/i,te:"ఇది అత్యవసర పరిస్థితి కావచ్చు. వెంటనే 112కు కాల్ చేసి వైద్య సహాయం పొందండి.",en:"This may be an emergency. Call 112 and seek emergency medical help immediately."}
];
const topics=[
{id:"fever",re:/జ్వరం|fever|temperature/i,te:"జ్వరం ఎప్పటి నుంచి ఉంది? ఉష్ణోగ్రత కొలిచారా?",en:"How long have you had the fever? Have you measured your temperature?"},
{id:"headache",re:/తలనొప్పి|తల నొప్పి|headache/i,te:"తలనొప్పి ఎప్పటి నుంచి ఉంది? ఒక్కసారిగా చాలా తీవ్రంగా మొదలైందా?",en:"How long have you had the headache? Did it start suddenly and severely?"},
{id:"cold",re:/జలుబు|ముక్కు కార|ముక్కు దిబ్బడ|runny nose|blocked nose|cold/i,te:"జలుబు ఎప్పటి నుంచి ఉంది? జ్వరం లేదా శ్వాస ఇబ్బంది కూడా ఉందా?",en:"How long have you had these cold symptoms? Do you also have fever or breathing difficulty?"},
{id:"cough",re:/దగ్గు|cough/i,te:"దగ్గు ఎప్పటి నుంచి ఉంది? రక్తం వస్తుందా లేదా శ్వాస ఇబ్బంది ఉందా?",en:"How long have you had the cough? Is there blood, or any difficulty breathing?"},
{id:"stomach",re:/కడుపు నొప్పి|కడుపులో నొప్పి|stomach pain|abdominal pain|కడుపులో మంట|acidity|గుండెల్లో మంట/i,te:"నొప్పి ఎక్కడ ఉంది? ఎంత తీవ్రంగా ఉంది? వాంతులు ఉన్నాయా?",en:"Where is the pain, how severe is it, and are you vomiting?"},
{id:"vomit",re:/వాంతి|వాంతులు|vomit|vomiting|nausea/i,te:"ఎన్ని సార్లు వాంతులు అయ్యాయి? నీళ్లు తాగి ఉంచుకోగలుగుతున్నారా?",en:"How many times have you vomited? Can you keep fluids down?"},
{id:"diarrhea",re:/విరేచనాలు|loose motions|diarrhea|diarrhoea/i,te:"ఈ రోజు ఎన్ని సార్లు విరేచనాలు అయ్యాయి? మలంలో రక్తం ఉందా?",en:"How many episodes have you had today? Is there blood in the stool?"}
];
let state={language:"te",topic:null,turns:0};
function reply(s,lang){
 s=String(s||"").trim();if(!s)return {reply:lang==="en"?"Please describe what is troubling you.":"మీకు ఉన్న సమస్యను చెప్పండి.",urgent:false};
 state.language=lang==="en"?"en":(/[అ-హ]/.test(s)?"te":state.language);
 const e=urgent.find(x=>x.re.test(s));if(e)return {reply:state.language==="en"?e.en:e.te,urgent:true};
 const t=topics.find(x=>x.re.test(s));
 if(t){state.topic=t.id;state.turns=1;return {reply:state.language==="en"?t.en:t.te,urgent:false};}
 if(state.topic){
 state.turns++;
 if(state.turns===2)return {reply:state.language==="en"?"Do you have any other symptoms, such as weakness, rash, dizziness, or pain elsewhere?":"ఇంకా నీరసం, దద్దుర్లు, తల తిరగడం లేదా వేరే చోట నొప్పి ఉన్నాయా?",urgent:false};
 if(state.turns===3)return {reply:state.language==="en"?"Please tell me your age and whether you have any long-term health condition or medicine allergy.":"మీ వయస్సు ఎంత? దీర్ఘకాలిక ఆరోగ్య సమస్యలు లేదా మందుల అలర్జీలు ఏమైనా ఉన్నాయా?",urgent:false};
 return {reply:state.language==="en"?"Thank you. I have noted these details in this conversation. I cannot diagnose or recommend medicines. Please contact a qualified healthcare professional for assessment. If symptoms become severe, seek urgent medical help.":"ధన్యవాదాలు. ఈ సంభాషణలో వివరాలు గుర్తుంచుకున్నాను. నేను వ్యాధిని నిర్ధారించలేను లేదా మందులు సూచించలేను. వైద్య పరీక్ష కోసం అర్హత కలిగిన వైద్య నిపుణుడిని సంప్రదించండి. లక్షణాలు తీవ్రమైతే వెంటనే వైద్య సహాయం పొందండి.",urgent:false};
 }
 return {reply:state.language==="en"?"I'm listening. Please describe the problem in your own words, when it started, and how it feels.":"నేను వింటున్నాను. మీ సమస్యను మీ మాటల్లో వివరించండి. ఎప్పటి నుంచి ఉంది, ఎలా అనిపిస్తోంది చెప్పండి.",urgent:false};
}
window.MedicalMithraAI={respond:reply,reset:function(){state={language:"te",topic:null,turns:0};},getState:function(){return Object.assign({},state);}};
})();