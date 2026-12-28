/* Medical Mithra Offline Conversation Engine v5. Rule-based intake prototype; not diagnostic or prescribing AI. */
(function(){
"use strict";
const urgent=[
{re:/chest pain|chest tight|గుండె నొప్పి|ఛాతి నొప్పి|శ్వాస తీసుకోలేను|ఊపిరి ఆడటం లేదు|can't breathe|cannot breathe|severe breathing|unconscious|స్పృహ తప్ప|మూర్ఛ|seizure|fits|heavy bleeding|రక్తస్రావం ఆగడం లేదు|stroke|ముఖం వంకర|మాట తడబడ/i,te:"ఇది అత్యవసర పరిస్థితి కావచ్చు. వెంటనే 112కు కాల్ చేయండి లేదా సమీప అత్యవసర విభాగానికి వెళ్లండి.",en:"This may be an emergency. Call 112 or go to the nearest emergency department now."},
{re:/worst headache|sudden severe headache|జీవితంలో ఎప్పుడూ లేనంత తలనొప్పి|ఒక్కసారిగా.*తీవ్ర.*తలనొప్పి|తల ఒక్కసారిగా పగిలినట్టు/i,te:"ఒక్కసారిగా వచ్చిన తీవ్రమైన తలనొప్పి ప్రమాద సూచన కావచ్చు. వెంటనే అత్యవసర వైద్య పరీక్ష చేయించుకోండి; అవసరమైతే 112కు కాల్ చేయండి.",en:"A sudden, extremely severe headache can be a warning sign. Seek emergency medical assessment now; call 112 if needed."}
];
const topics=[
{id:"headache",re:/తలనొప్పి|తల నొప్పి|తల నొప్పిగా|తల చాలా నొప్పి|తల పగిలిపోతున్నట్టు|తల పగిలినట్టు|తల బరువుగా|నా తల.*(నొప్పి|పగిలి|బరువు)|తల.*నొప్పి|headache|my head hurts|head hurts|pain in my head/i,te:"తలనొప్పి ఎప్పటి నుంచి ఉంది? ఒక్కసారిగా చాలా తీవ్రంగా మొదలైందా?",en:"How long have you had the headache? Did it start suddenly and severely?"},
{id:"fever",re:/జ్వరం|ఒళ్ళు వేడిగా|శరీరం వేడిగా|fever|high temperature/i,te:"జ్వరం ఎప్పటి నుంచి ఉంది? ఉష్ణోగ్రత కొలిచారా?",en:"How long have you had the fever? Have you measured your temperature?"},
{id:"cold",re:/జలుబు|ముక్కు కార|ముక్కు దిబ్బడ|తుమ్ములు|runny nose|blocked nose|common cold/i,te:"జలుబు ఎప్పటి నుంచి ఉంది? జ్వరం లేదా శ్వాస ఇబ్బంది కూడా ఉందా?",en:"How long have you had these cold symptoms? Do you also have fever or breathing difficulty?"},
{id:"cough",re:/దగ్గు|దగ్గుతున్న|cough|coughing/i,te:"దగ్గు ఎప్పటి నుంచి ఉంది? రక్తం వస్తుందా లేదా శ్వాస ఇబ్బంది ఉందా?",en:"How long have you had the cough? Is there blood, or any difficulty breathing?"},
{id:"stomach",re:/కడుపు నొప్పి|కడుపులో నొప్పి|పొట్ట నొప్పి|పొట్టలో నొప్పి|కడుపులో మంట|గుండెల్లో మంట|stomach pain|abdominal pain|belly ache|acidity|heartburn/i,te:"నొప్పి ఎక్కడ ఉంది? ఎంత తీవ్రంగా ఉంది? వాంతులు ఉన్నాయా?",en:"Where is the pain, how severe is it, and are you vomiting?"},
{id:"vomit",re:/వాంతి|వాంతులు|వాంతి వస్త|వికారం|vomit|vomiting|nausea/i,te:"ఎన్ని సార్లు వాంతులు అయ్యాయి? నీళ్లు తాగి ఉంచుకోగలుగుతున్నారా?",en:"How many times have you vomited? Can you keep fluids down?"},
{id:"diarrhea",re:/విరేచనాలు|లూజ్ మోషన్స్|loose motions|diarrhea|diarrhoea/i,te:"ఈ రోజు ఎన్ని సార్లు విరేచనాలు అయ్యాయి? మలంలో రక్తం ఉందా?",en:"How many episodes have you had today? Is there blood in the stool?"}
];
const blank=()=>({language:"te",topic:null,pending:null,completed:false,details:{age:null,duration:null,onset:null,otherSymptoms:null,conditions:null,allergies:null}});
let state=blank();
const isNone=s=>/లేవు|లేదు|ఏమీ లేదు|ఏమీ లేవు|ఏమి లేదు|ఏమి లేవు|సమస్య లేదు|no symptoms|no allergies|no known allergies|no medical conditions|none|nothing/i.test(s);
function extractAge(s){
 const m=s.match(/(?:నా\s*)?(?:వయస్సు|వయసు)\s*(\d{1,3})|\b(?:i am|i'm|age is|aged)\s*(\d{1,3})\b|\b(\d{1,3})\s*(?:years? old|yrs? old|years? of age|years?)\b/i);
 let n=m?Number(m[1]||m[2]||m[3]):NaN;
 if(!(n>0&&n<120)){
  const words={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
  const w=s.toLowerCase().match(/\b(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[- ]?(one|two|three|four|five|six|seven|eight|nine))?\b/);
  if(w)n=words[w[1]]+(w[2]?words[w[2]]:0);
  else{
   const te=s.match(/(ఇరవై|ముప్పై|నలభై|యాభై|అరవై|డెబ్బై|ఎనభై|తొంభై|పది|పదకొండు|పన్నెండు|పదమూడు|పద్నాలుగు|పదిహేను|పదహారు|పదిహేడు|పద్దెనిమిది|పంతొమ్మిది)(?:\s*(ఒకటి|రెండు|మూడు|నాలుగు|ఐదు|ఆరు|ఏడు|ఎనిమిది|తొమ్మిది))?/);
   if(te){const tens={"ఇరవై":20,"ముప్పై":30,"నలభై":40,"యాభై":50,"అరవై":60,"డెబ్బై":70,"ఎనభై":80,"తొంభై":90,"పది":10,"పదకొండు":11,"పన్నెండు":12,"పదమూడు":13,"పద్నాలుగు":14,"పదిహేను":15,"పదహారు":16,"పదిహేడు":17,"పద్దెనిమిది":18,"పంతొమ్మిది":19};const units={"ఒకటి":1,"రెండు":2,"మూడు":3,"నాలుగు":4,"ఐదు":5,"ఆరు":6,"ఏడు":7,"ఎనిమిది":8,"తొమ్మిది":9};n=tens[te[1]]+(te[2]?units[te[2]]:0);}
  }
 }
 return n>0&&n<120?n:null;
}
function extractDuration(s){let m=s.match(/\b\d+\s*(?:minutes?|mins?|hours?|hrs?|days?|weeks?|months?)\b/i)||s.match(/\d+\s*(?:నిమిషాలు|నిమిషాల|గంటలు|గంటల|రోజులు|రోజుల|వారాలు|వారాల|నెలలు|నెలల)/);if(m)return m[0];if(/ఒక గంట|గంట క్రితం|గంట నుంచి|గంటల నుంచి|రెండు గంట|మూడు గంట|నాలుగు గంట|ఐదు గంట|ఆరు గంట|ఏడు గంట|ఎనిమిది గంట|తొమ్మిది గంట|పది గంట|కొన్ని గంట|ఈ ఉదయం నుంచి|నిన్నటి నుంచి|one hour|an hour|two hours|three hours|since morning|since yesterday/i.test(s))return s;return null;}
function answerPending(s){
 const d=state.details,p=state.pending;
 if(!p)return;
 if(p==="duration"){d.duration=extractDuration(s)||s;state.pending="onset";return;}
 if(p==="onset"){if(/అవును|yes|sudden|ఒక్కసారిగా/i.test(s)){d.onset="sudden severe";state.pending="urgent";}else{d.onset="not sudden";state.pending=null;}return;}
 if(p==="otherSymptoms"){d.otherSymptoms=isNone(s)?"none":s;state.pending=null;return;}
 if(p==="age"){d.age=extractAge(s);if(d.age!==null)state.pending=null;return;}
 if(p==="conditions"){d.conditions=isNone(s)?"none":s;state.pending=null;return;}
 if(p==="allergies"){d.allergies=isNone(s)?"none":s;state.pending=null;return;}
}
function response(reply,urgentFlag){return {reply,urgent:!!urgentFlag,completed:!!state.completed,topic:state.topic,details:Object.assign({},state.details)};}
function next(){
 const en=state.language==="en",d=state.details;
 if(!d.duration){state.pending="duration";return en?"When did this start?":"ఇది ఎప్పటి నుంచి ఉంది?";}
 if(d.otherSymptoms===null){state.pending="otherSymptoms";return en?"Do you have any other symptoms? You can say 'none'.":"ఇంకా ఏవైనా లక్షణాలు ఉన్నాయా? లేకపోతే 'లేవు' అని చెప్పండి.";}
 if(d.age===null){state.pending="age";return en?"What is your age?":"మీ వయస్సు ఎంత?";}
 if(d.conditions===null){state.pending="conditions";return en?"Do you have any long-term health conditions such as diabetes, asthma or high blood pressure? Say 'none' if not.":"షుగర్, బీపీ, ఆస్తమా వంటి దీర్ఘకాలిక ఆరోగ్య సమస్యలు ఉన్నాయా? లేకపోతే 'లేవు' అని చెప్పండి.";}
 if(d.allergies===null){state.pending="allergies";return en?"Do you have any medicine allergies? Say 'none' if not.":"ఏవైనా మందుల అలర్జీలు ఉన్నాయా? లేకపోతే 'లేవు' అని చెప్పండి.";}
 state.pending=null;state.completed=true;
 return en?"Thank you. I recorded the details you provided in this conversation. This prototype cannot diagnose or select or dispense medicines. A qualified healthcare professional must review your symptoms, age, medical history and allergies before treatment. Seek urgent care if symptoms are severe, sudden or worsening.":"ధన్యవాదాలు. మీరు చెప్పిన వివరాలను ఈ సంభాషణలో నమోదు చేశాను. ఈ ప్రోటోటైప్ వ్యాధిని నిర్ధారించదు, మందులను ఎంచుకోదు లేదా పంపిణీ చేయదు. చికిత్సకు ముందు వైద్య నిపుణుడు మీ లక్షణాలు, వయస్సు, ఆరోగ్య చరిత్ర, అలర్జీలను పరిశీలించాలి. లక్షణాలు తీవ్రమైతే, అకస్మాత్తుగా వస్తే లేదా పెరుగుతుంటే వెంటనే వైద్య సహాయం పొందండి.";
}
function reply(input,lang){
 const s=String(input||"").trim();if(!s)return response("మీ సమస్యను మీ మాటల్లో చెప్పండి.",false);
 state.language=lang==="en"?"en":(/[అ-హ]/.test(s)?"te":state.language);
 const en=state.language==="en";
 const emergency=urgent.find(x=>x.re.test(s));if(emergency)return response(en?emergency.en:emergency.te,true);
 if(state.topic&&state.completed){const newTopic=topics.find(x=>x.re.test(s));if(newTopic){state=blank();state.language=en?"en":"te";state.topic=newTopic.id;return response(en?newTopic.en:newTopic.te,false);}return response(en?"This symptom check is complete. Start a new conversation to discuss another concern.":"ఈ లక్షణాల వివరాల సేకరణ పూర్తయింది. మరో సమస్య గురించి మాట్లాడాలంటే కొత్త సంభాషణ ప్రారంభించండి.",false);}
 if(state.topic){
   // Extract clearly stated details even if the patient answers out of order.
   const age=extractAge(s);if(age!==null){state.details.age=age;if(state.pending==="age")state.pending=null;}
   if(state.pending!=="age"&&state.pending!=="conditions"&&state.pending!=="allergies"&&state.pending!=="otherSymptoms"&&state.pending!=="duration"&&state.pending!=="onset"&&age!==null){}
   // An answer to the currently pending question is handled before looking for a new symptom.
   if(age===null)answerPending(s);
   if(state.pending==="urgent"){const e=urgent[1];state.pending=null;state.completed=true;return response(en?e.en:e.te,true);}
   if(state.pending==="age"&&state.details.age===null)return response(en?"Please tell me your age in years, for example: 20 years.":"దయచేసి మీ వయస్సును సంవత్సరాల్లో చెప్పండి. ఉదాహరణ: 20 సంవత్సరాలు.",false);
   return response(next(),false);
 }
 const topic=topics.find(x=>x.re.test(s));
 if(topic){state.topic=topic.id;state.details=blank().details;return response(en?topic.en:topic.te,false);}
 return response(en?"I'm listening. Describe what you feel in your own words and when it started.":"నేను వింటున్నాను. మీ సమస్యను మీ మాటల్లో వివరించండి. ఎప్పటి నుంచి ఉంది చెప్పండి.",false);
}
window.MedicalMithraAI={respond:reply,reset:function(){state=blank();},getState:function(){return JSON.parse(JSON.stringify(state));}};
})();