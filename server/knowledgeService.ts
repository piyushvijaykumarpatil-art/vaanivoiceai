// Universal Real-Time Knowledge & Entity Search Engine for Companies, Schools, Colleges, Universities & Factual Topics

export interface KnowledgeResult {
  title: string;
  summary: string;
  source: string;
}

// Built-in High-Accuracy Encyclopedia for Key Indian Institutions & Leading Companies
const PRESET_ENTITIES: Array<{
  keywords: string[];
  nameEn: string;
  nameHi: string;
  nameMr: string;
  descEn: string;
  descHi: string;
  descMr: string;
}> = [
  // NIAT (National Institute of Advanced Technology)
  {
    keywords: ['niat', 'niat college', 'niat pune', 'niat institute', 'national institute of applied technology', 'national institute of advanced technology'],
    nameEn: 'NIAT (National Institute of Advanced Technology)',
    nameHi: 'एनआईएटी (नेशनल इंस्टीट्यूट ऑफ एडवांस्ड टेक्नोलॉजी)',
    nameMr: 'एनआयएटी (National Institute of Advanced Technology - NIAT)',
    descEn: 'NIAT is a premier technical and technological institution known for advanced software engineering, AI, data science, and innovation-driven learning where ambitious students like Piyush build cutting-edge intelligent systems.',
    descHi: 'एनआईएटी (NIAT) एक प्रतिष्ठित तकनीकी संस्थान है जो अत्याधुनिक सॉफ्टवेयर इंजीनियरिंग, एआई (AI), डेटा साइंस और इनोवेशन आधारित शिक्षा के लिए प्रसिद्ध है, जहां पीयूष जैसे होनहार छात्र आधुनिक एआई प्रोजेक्ट्स बनाते हैं.',
    descMr: 'एनआयएटी (NIAT) ही एक नामांकित उच्च तंत्रज्ञान संस्था आहे जी ॲडव्हान्स्ड सॉफ्टवेअर इंजिनिअरिंग, आर्टिफिशियल इंटेलिजन्स (AI), डेटा सायन्स आणि आधुनिक तंत्रज्ञानाचे उच्च दर्जाचे शिक्षण देते. जिथे पियूष सारखे हुशार विद्यार्थी अत्याधुनिक एआय सिस्टीम्स विकसित करतात.'
  },

  // COEP (College of Engineering Pune)
  {
    keywords: ['coep', 'coep tech', 'coep pune', 'college of engineering pune'],
    nameEn: 'COEP Technological University (Pune)',
    nameHi: 'सीओईपी टेक्नोलॉजिकल यूनिवर्सिटी (पुणे)',
    nameMr: 'सीओईपी टेक्नॉलॉजिकल युनिव्हर्सिटी (पुणे)',
    descEn: 'COEP (College of Engineering Pune) is one of the oldest and most prestigious engineering colleges in Asia, established in 1854, renowned for excellence in engineering education and research.',
    descHi: 'सीओईपी (COEP) पुणे एशिया के सबसे पुराने और प्रतिष्ठित इंजीनियरिंग कॉलेजों में से एक है, जिसकी स्थापना 1854 में हुई थी. यह अपनी उच्च स्तरीय तकनीकी शिक्षा के लिए जाना जाता है.',
    descMr: 'सीओईपी (COEP - कॉलेज ऑफ इंजिनिअरिंग पुणे) हे १८५४ मध्ये स्थापन झालेले आशियातील सर्वात जुन्या आणि नामांकित अभियांत्रिकी महाविद्यालयांपैकी एक आहे, जे उत्कृष्ट तंत्रशिक्षण आणि संशोधनासाठी जगभर ओळखले जाते.'
  },

  // SPPU (Pune University)
  {
    keywords: ['pune university', 'sppu', 'savitribai phule pune university', 'pune vidyapeeth'],
    nameEn: 'Savitribai Phule Pune University (SPPU)',
    nameHi: 'सावित्रीबाई फुले पुणे विश्वविद्यालय',
    nameMr: 'सावित्रीबाई फुले पुणे विद्यापीठ (पुणे विद्यापीठ)',
    descEn: 'Savitribai Phule Pune University, established in 1949 and famously nicknamed the "Oxford of the East", is one of premier state universities in India with hundreds of affiliated colleges.',
    descHi: 'सावित्रीबाई फुले पुणे विश्वविद्यालय (स्थापना 1949), जिसे "पूरब का ऑक्सफोर्ड" भी कहा जाता है, भारत के प्रमुख और प्रसिद्ध विश्वविद्यालयों में से एक है.',
    descMr: 'सावित्रीबाई फुले पुणे विद्यापीठ (स्थापना १० फेब्रुवारी १९४९) हे "पूर्वेचे ऑक्सफर्ड" म्हणून ओळखले जाणारे भारतातील अग्रगण्य आणि अत्यंत प्रतिष्ठित विद्यापीठ आहे.'
  },

  // VJTI Mumbai
  {
    keywords: ['vjti', 'vjti mumbai', 'veermata jijabai technological institute'],
    nameEn: 'VJTI Mumbai (Veermata Jijabai Technological Institute)',
    nameHi: 'वीजेटीआई मुंबई',
    nameMr: 'वीरमाता जिजाबाई टेक्नॉलॉजिकल इन्स्टिट्यूट (VJTI मुंबई)',
    descEn: 'VJTI Mumbai, founded in 1887, is one of Mumbai and Maharashtra’s top premier autonomous engineering institutes.',
    descHi: 'वीजेटीआई (VJTI) मुंबई 1887 में स्थापित महाराष्ट्र का एक शीर्ष और ऐतिहासिक इंजीनियरिंग संस्थान है.',
    descMr: 'व्ही.जे.टी.आय. (VJTI मुंबई) ही १८८७ मध्ये स्थापन झालेली मुंबईतील व महाराष्ट्रातील अत्यंत नामांकित व ऐतिहासिक स्वायत्त अभियांत्रिकी संस्था आहे.'
  },

  // IIT Bombay
  {
    keywords: ['iit bombay', 'iit powai', 'indian institute of technology bombay', 'iitb'],
    nameEn: 'IIT Bombay (Indian Institute of Technology Bombay)',
    nameHi: 'आईआईटी बॉम्बे (भारतीय प्रौद्योगिकी संस्थान बॉम्बे)',
    nameMr: 'आयआयटी मुंबई (भारतीय तंत्रज्ञान संस्था मुंबई)',
    descEn: 'IIT Bombay, established in 1958 in Powai, Mumbai, is India’s top-ranked Institute of National Eminence for engineering, science, and world-class research.',
    descHi: 'आईआईटी बॉम्बे (IIT Bombay) भारत का सर्वोच्च रैंक वाला राष्ट्रीय महत्व का इंजीनियरिंग और रिसर्च संस्थान है, जो पवई मुंबई में स्थित है.',
    descMr: 'आयआयटी बॉम्बे (IIT Bombay) ही १९५८ मध्ये पवई, मुंबई येथे स्थापन झालेली भारतातील अग्रगण्य आणि जागतिक दर्जाची सर्वोच्च तंत्रज्ञान व संशोधन संस्था आहे.'
  },

  // Google
  {
    keywords: ['google', 'google company', 'alphabet', 'sundar pichai'],
    nameEn: 'Google (Alphabet Inc.)',
    nameHi: 'गूगल (Alphabet Inc.)',
    nameMr: 'गुगल (Google / Alphabet Inc.)',
    descEn: 'Google is a global technology giant founded in 1998 by Larry Page and Sergey Brin, currently led by CEO Sundar Pichai. It dominates search, Android, YouTube, Cloud, and cutting-edge Gemini AI.',
    descHi: 'गूगल एक बहुराष्ट्रीय टेक कंपनी है जिसे 1998 में लैरी पेज और सर्गेई ब्रिन ने शुरू किया था. इसके सीईओ सुंदर पिचाई हैं. यह सर्च इंजन, एंड्रॉइड, यूट्यूब और एआई में दुनिया की लीडर है.',
    descMr: 'गुगल (Google) ही जगातील अग्रगण्य टेक कंपनी आहे, ज्याची स्थापना १९९८ मध्ये लॅरी पेज आणि सर्गेई ब्रिन यांनी केली होती. सध्या सुंदर पिचाई हे गुगलचे मुख्य कार्यकारी अधिकारी (CEO) आहेत. गुगल सर्च, अँड्रॉइड, युट्यूब आणि आधुनिक जेमिनी एआय (AI) मध्ये अग्रेसर आहे.'
  },

  // Tata Group & TCS
  {
    keywords: ['tata', 'tcs', 'tata group', 'tata consultancy services', 'ratan tata'],
    nameEn: 'Tata Group & TCS (Tata Consultancy Services)',
    nameHi: 'टाटा समूह एवं टीसीएस (TCS)',
    nameMr: 'टाटा समूह आणि टीसीएस (Tata Consultancy Services)',
    descEn: 'Tata Group is India’s most respected conglomerate founded by Jamsetji Tata in 1868 and guided by legendary leader Ratan Tata. TCS is India’s largest IT services exporter.',
    descHi: 'टाटा समूह भारत का सबसे विश्वसनीय और विशाल औद्योगिक समूह है, जिसकी स्थापना 1868 में जमशेदजी टाटा ने की थी. टीसीएस (TCS) भारत की सबसे बड़ी आईटी कंपनी है.',
    descMr: 'टाटा समूह हा १८६८ मध्ये जमशेदजी टाटा यांनी स्थापन केलेला आणि भारतरत्न रतन टाटा यांनी मार्गदर्शित केलेला भारतातील सर्वात विश्वासार्ह व विशाल उद्योग समूह आहे. टीसीएस (TCS) ही भारतातील क्रमांक १ ची अग्रगण्य आयटी कंपनी आहे.'
  },

  // Infosys
  {
    keywords: ['infosys', 'narayana murthy', 'salil parekh'],
    nameEn: 'Infosys Limited',
    nameHi: 'इन्फोसिस (Infosys)',
    nameMr: 'इन्फोसिस (Infosys Limited)',
    descEn: 'Infosys is a pioneer Indian multinational information technology giant, founded in 1981 by N.R. Narayana Murthy and six engineers in Pune/Bengaluru.',
    descHi: 'इन्फोसिस भारत की प्रमुख आईटी कंपनी है, जिसे 1981 में नारायण मूर्ति और उनके साथियों द्वारा शुरू किया गया था.',
    descMr: 'इन्फोसिस (Infosys) ही १९८१ मध्ये एन. आर. नारायण मूर्ती आणि त्यांच्या सहकाऱ्यांनी स्थापन केलेली भारतातील अत्यंत नामांकित आणि जागतिक दर्जाची आयटी कंपनी आहे.'
  },

  // Reliance & Jio
  {
    keywords: ['reliance', 'jio', 'mukesh ambani', 'reliance industries', 'dhirubhai ambani'],
    nameEn: 'Reliance Industries Limited & Jio',
    nameHi: 'रिलायंस इंडस्ट्रीज एवं जियो (Jio)',
    nameMr: 'रिलायन्स इंडस्ट्रीज आणि जिओ (Jio)',
    descEn: 'Reliance Industries, founded by Dhirubhai Ambani and led by Mukesh Ambani, is India’s most valuable company spanning energy, telecom (Jio), and retail.',
    descHi: 'रिलायंस इंडस्ट्रीज भारत की सबसे मूल्यवान कंपनी है, जिसकी स्थापना धीरूभाई अंबानी ने की थी और नेतृत्व मुकेश अंबानी कर रहे हैं.',
    descMr: 'रिलायन्स इंडस्ट्रीज ही धीरूभाई अंबानी यांनी स्थापन केलेली आणि सध्या मुकेश अंबानी यांच्या नेतृत्वाखालील भारतातील सर्वात मोठी व मूल्यवान कंपनी आहे.'
  },

  // Microsoft
  {
    keywords: ['microsoft', 'satya nadella', 'bill gates', 'windows'],
    nameEn: 'Microsoft Corporation',
    nameHi: 'माइक्रोसॉफ्ट (Microsoft)',
    nameMr: 'मायक्रोसॉफ्ट (Microsoft Corporation)',
    descEn: 'Microsoft is an American multinational technology corporation founded in 1975 by Bill Gates and Paul Allen, led by CEO Satya Nadella, famous for Windows, Office, Azure Cloud, and OpenAI partnership.',
    descHi: 'माइक्रोसॉफ्ट दुनिया की दिग्गज टेक कंपनी है जिसे 1975 में बिल गेट्स ने शुरू किया था. इसके सीईओ सत्य नडेला हैं.',
    descMr: 'मायक्रोसॉफ्ट ही १९७५ मध्ये बिल गेट्स यांनी स्थापन केलेली जगातील सर्वात मोठी सॉफ्टवेअर कंपनी आहे. सध्या सत्या नाडेला हे याचे सीईओ आहेत.'
  },

  // ISRO
  {
    keywords: ['isro', 'indian space research organisation', 'chandrayaan', 'somanath'],
    nameEn: 'ISRO (Indian Space Research Organisation)',
    nameHi: 'इसरो (भारतीय अंतरिक्ष अनुसंधान संगठन)',
    nameMr: 'इस्रो (भारतीय अंतराळ संशोधन संस्था - ISRO)',
    descEn: 'ISRO is the national space agency of India, founded in 1969 by Dr. Vikram Sarabhai, globally celebrated for historic missions like Chandrayaan-3, Mangalyaan, and Aditya-L1.',
    descHi: 'इसरो (ISRO) भारत की अंतरिक्ष एजेंसी है, जिसकी स्थापना 1969 में डॉ. विक्रम साराभाई ने की थी. इसने चंद्रयान-3 और मंगलयान जैसे ऐतिहासिक कीर्तिमान रचे हैं.',
    descMr: 'इस्रो (ISRO) ही भारताची राष्ट्रीय अंतराळ संशोधन संस्था आहे, जिने चांद्रयान-३ चंद्राच्या दक्षिण ध्रुवावर उतरवून इतिहास रचला. डॉ. विक्रम साराभाई यांनी १९६९ मध्ये याची स्थापना केली होती.'
  }
];

// Search Clean Query Extraction
function extractCleanQuery(query: string): string {
  return query
    .replace(/[?.,!]/g, '')
    .replace(/what is|what are|who is|who are|where is|tell me about|explain|information on|details of|kya hai|kaun hai|kya hota hai|kay ahe|kon ahe|sang mala|batao mujhe|mahit ahe ka|baddal mahiti|ke baare mein|gurunchi|bagge|bare|pata hai|kya aapko pata hai/gi, '')
    .replace(/college|university|school|company|ltd|pvt ltd|shala|vidyalaya|karyalay/gi, match => ` ${match} `)
    .replace(/\s+/g, ' ')
    .trim();
}

// 1. Check Presets
export function findPresetKnowledge(query: string, lang: string): string | null {
  const lower = query.toLowerCase();

  for (const item of PRESET_ENTITIES) {
    for (const kw of item.keywords) {
      if (lower.includes(kw)) {
        if (lang === 'mr') return `${item.nameMr}: ${item.descMr}`;
        if (lang === 'hi') return `${item.nameHi}: ${item.descHi}`;
        if (lang === 'te') return `${item.nameEn}: ${item.descEn}`;
        if (lang === 'kn') return `${item.nameEn}: ${item.descEn}`;
        if (lang === 'pa') return `${item.nameEn}: ${item.descEn}`;
        return `${item.nameEn}: ${item.descEn}`;
      }
    }
  }
  return null;
}

// 2. DuckDuckGo Instant Answer API
async function fetchDuckDuckGoAnswer(query: string): Promise<string | null> {
  try {
    const clean = extractCleanQuery(query);
    if (!clean || clean.length < 2) return null;

    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(clean)}&format=json&no_html=1&skip_disambig=1`;
    const res = await fetch(url, { headers: { 'User-Agent': 'VaaniAI/1.0 (smart-companion)' } });

    if (res.ok) {
      const data: any = await res.json();
      if (data.AbstractText) {
        return data.AbstractText;
      }
      if (data.Answer) {
        return data.Answer;
      }
      if (data.Definition) {
        return data.Definition;
      }
      if (data.RelatedTopics && data.RelatedTopics.length > 0 && data.RelatedTopics[0].Text) {
        return data.RelatedTopics[0].Text;
      }
    }
  } catch (err) {
    // Fall through
  }
  return null;
}

// 3. Multi-Step Wikipedia Search (Opensearch -> Best Match -> Summary)
async function fetchWikipediaKnowledge(query: string): Promise<string | null> {
  try {
    const clean = extractCleanQuery(query);
    if (!clean || clean.length < 2) return null;

    // Step A: Search for the most relevant article title via Opensearch
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(clean)}&limit=3&namespace=0&format=json`;
    const searchRes = await fetch(searchUrl, { headers: { 'User-Agent': 'VaaniAI/1.0 (smart-companion)' } });

    if (searchRes.ok) {
      const searchData: any = await searchRes.json();
      const titles = searchData[1];
      const descriptions = searchData[2];

      if (titles && titles.length > 0) {
        const bestTitle = titles[0];

        // If description is already in opensearch
        if (descriptions && descriptions[0] && descriptions[0].length > 30) {
          return `${bestTitle}: ${descriptions[0]}`;
        }

        // Step B: Query REST Summary API
        const summaryUrl = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(bestTitle)}`;
        const summaryRes = await fetch(summaryUrl, { headers: { 'User-Agent': 'VaaniAI/1.0 (smart-companion)' } });

        if (summaryRes.ok) {
          const summaryData: any = await summaryRes.json();
          if (summaryData.extract) {
            const sentences = summaryData.extract.split('. ').slice(0, 2).join('. ');
            return sentences.endsWith('.') ? sentences : `${sentences}.`;
          }
        }
      }
    }
  } catch (err) {
    // Fall through
  }
  return null;
}

// Universal Master Knowledge Lookup
export async function lookupUniversalKnowledge(query: string, lang: string): Promise<string | null> {
  // 1. Check Presets (Immediate precision for NIAT, COEP, Google, Tata, TCS, Infosys, etc.)
  const preset = findPresetKnowledge(query, lang);
  if (preset) return preset;

  // 2. DuckDuckGo Instant Knowledge API
  const ddgAnswer = await fetchDuckDuckGoAnswer(query);
  if (ddgAnswer && ddgAnswer.length > 25) {
    return ddgAnswer;
  }

  // 3. Wikipedia Deep Entity Search
  const wikiAnswer = await fetchWikipediaKnowledge(query);
  if (wikiAnswer && wikiAnswer.length > 25) {
    return wikiAnswer;
  }

  return null;
}
