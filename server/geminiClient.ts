import { buildSystemInstruction } from './prompts.js';
import { PersonalityType, LanguageCode, MemoryItem, EmotionState, VoiceGender, KnowledgeDomain } from '../src/types/index.js';
import { answerTimeOrFestivalQuery, getLiveWeatherForecast, getInspirationalQuote } from './calendarService.js';
import { lookupUniversalKnowledge } from './knowledgeService.js';

interface GenerateChatOptions {
  message: string;
  history?: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }>;
  personality?: PersonalityType;
  language?: LanguageCode;
  voiceGender?: VoiceGender;
  knowledgeDomain?: KnowledgeDomain;
  memories?: MemoryItem[];
  memoryMode?: string;
  apiKey?: string;
}

export interface ChatResponseResult {
  text: string;
  detectedLanguage: LanguageCode;
  detectedEmotion: EmotionState;
  suggestedMemory?: string;
}

export function estimateEmotion(text: string): EmotionState {
  const lower = text.toLowerCase();
  
  if (lower.includes('tired') || lower.includes('exhausted') || lower.includes('sleepy') || lower.includes('झोप') || lower.includes('थक') || lower.includes('thakva') || lower.includes('thaka') || lower.includes('neend')) {
    return 'tired';
  }
  if (lower.includes('sad') || lower.includes('bad day') || lower.includes('crying') || lower.includes('dukh') || lower.includes('खराब') || lower.includes('kharab') || lower.includes('वाईट') || lower.includes('vait') || lower.includes('upset') || lower.includes('depress') || lower.includes('hurt')) {
    return 'sad';
  }
  if (lower.includes('yay') || lower.includes('got the job') || lower.includes('job mil') || lower.includes('won') || lower.includes('passed') || lower.includes('awesome') || lower.includes('congrat') || lower.includes('आनंद') || lower.includes('anand') || lower.includes('party') || lower.includes('celebrat')) {
    return 'excited';
  }
  if (lower.includes('happy') || lower.includes('great') || lower.includes('मस्त') || lower.includes('mast') || lower.includes('खुश') || lower.includes('khush') || lower.includes('chhan') || lower.includes('छान') || lower.includes('good') || lower.includes('awesome')) {
    return 'happy';
  }
  if (lower.includes('angry') || lower.includes('furious') || lower.includes('hate') || lower.includes('gussa') || lower.includes('राग') || lower.includes('rag') || lower.includes('annoy')) {
    return 'angry';
  }
  if (lower.includes('stress') || lower.includes('exam') || lower.includes('interview') || lower.includes('nervous') || lower.includes('tension') || lower.includes('चिंता') || lower.includes('chinta') || lower.includes('bheeti') || lower.includes('भीती') || lower.includes('scared') || lower.includes('worried')) {
    return 'stressed';
  }
  if (lower.includes('lonely') || lower.includes('alone') || lower.includes('ekla') || lower.includes('एकटे') || lower.includes('akela')) {
    return 'lonely';
  }
  if (lower.includes('peace') || lower.includes('relax') || lower.includes('quiet') || lower.includes('शांत') || lower.includes('shant') || lower.includes('meditat')) {
    return 'calm';
  }
  
  return 'neutral';
}

function getRandomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

// Live Open-Domain Knowledge Retrieval via Wikipedia & Knowledge Graph
async function fetchLiveKnowledge(query: string): Promise<string | null> {
  try {
    const cleanQuery = query
      .replace(/[?.,!]/g, '')
      .replace(/what is|what are|who is|who are|where is|where are|how does|why is|tell me about|explain|meaning of|kya hai|kaun hai|kya hota hai|kay ahe|kon ahe|sang mala|batao mujhe|enti|enu|ki|enna/gi, '')
      .trim();

    if (!cleanQuery || cleanQuery.length < 2) return null;

    const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(cleanQuery)}`;
    const res = await fetch(url, { headers: { 'User-Agent': 'VaaniAI/1.0 (voice-companion@vaani.ai)' } });

    if (res.ok) {
      const data: any = await res.json();
      if (data.extract) {
        const sentences = data.extract.split('. ').slice(0, 2).join('. ');
        return sentences.endsWith('.') ? sentences : `${sentences}.`;
      }
    }
  } catch (e) {
    // Silently fall through
  }
  return null;
}

// Deep Multilingual Language Detection for All Indian Languages
function detectLanguage(text: string, requestedLanguage?: LanguageCode): LanguageCode {
  if (requestedLanguage && requestedLanguage !== 'auto') {
    return requestedLanguage;
  }

  // 1. Script-based Unicode detection
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te'; // Telugu
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn'; // Kannada
  if (/[\u0A00-\u0A7F]/.test(text)) return 'pa'; // Punjabi / Gurmukhi
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta'; // Tamil
  if (/[\u0980-\u09FF]/.test(text)) return 'bn'; // Bengali
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu'; // Gujarati

  const lower = text.toLowerCase();

  // Distinct Telugu Romanized keywords
  if (lower.includes('namaskaram') || lower.includes('ela unnaru') || lower.includes('bagunnara') || lower.includes('meeru') || lower.includes('enti') || lower.includes('eppudu') || lower.includes('dhanyavadalu')) {
    return 'te';
  }

  // Distinct Kannada Romanized keywords
  if (lower.includes('namaskara') || lower.includes('hegidira') || lower.includes('chennagidira') || lower.includes('enu') || lower.includes('yavaga') || lower.includes('dhanyavadagalu')) {
    return 'kn';
  }

  // Distinct Punjabi Romanized keywords
  if (lower.includes('sat sri akaal') || lower.includes('kive ho') || lower.includes('ki chalda') || lower.includes('tussi') || lower.includes('dhanwad') || lower.includes('paaji')) {
    return 'pa';
  }

  // Distinct Tamil Romanized keywords
  if (lower.includes('vanakkam') || lower.includes('eppadi irukkinga') || lower.includes('nandri') || lower.includes('enna') || lower.includes('eppadi')) {
    return 'ta';
  }

  // Distinct Bengali Romanized keywords
  if (lower.includes('nomoshkar') || lower.includes('kemon acho') || lower.includes('kemon achen') || lower.includes('dhonnobad') || lower.includes('ki khobor')) {
    return 'bn';
  }

  // Distinct Gujarati Romanized keywords
  if (lower.includes('kem cho') || lower.includes('majama') || lower.includes('aabhar') || lower.includes('su chale che')) {
    return 'gu';
  }

  // Distinct Marathi Devanagari & Romanized keywords
  const marathiKeywords = [
    'काय', 'आहे', 'कसा', 'कशी', 'कसे', 'चाललंय', 'करतोस', 'करतेस', 'जेवलास', 'जेवलीस', 'कुठे', 'कोण', 'सांग', 'मला', 'तुला', 'तुझं', 'माझं', 'कसं', 'छान', 'मस्त', 'धन्यवाद', 'नमस्कार', 'माहिती', 'वेळ', 'दिवस', 'अभ्यास', 'गोष्ट', 'विनोद', 'कधी', 'नको', 'होय', 'नाही', 'बरोबर', 'खरं', 'बाई', 'दादा', 'भावा',
    'kay', 'chalalay', 'kasa', 'kashi', 'kase', 'ahes', 'aahe', 'jevlas', 'jevliska', 'kartos', 'kartes', 'kuthe', 'kuth', 'kon', 'mala', 'tula', 'tujha', 'tujhe', 'majha', 'sang', 'nav', 'kiti', 'vajle', 'vait', 'chhan', 'mast', 'dhanyavad', 'namaskar', 'gosht', 'vinod', 'kadhich', 'bhava', 'dada'
  ];

  // Distinct Hindi Devanagari & Romanized keywords
  const hindiKeywords = [
    'क्या', 'है', 'कैसा', 'कैसी', 'कैसे', 'कर', 'रहा', 'रही', 'रहे', 'खाना', 'खाया', 'कहाँ', 'कौन', 'बताओ', 'मुझे', 'तुम्हें', 'आपका', 'मेरा', 'अच्छा', 'बढ़िया', 'शुक्रिया', 'नमस्ते', 'जानकारी', 'समय', 'टाइम', 'दिन', 'पढ़ाई', 'कहानी', 'चुटकुला', 'शायरी', 'कब', 'मत', 'हाँ', 'नहीं', 'सही', 'सच', 'भैया',
    'kya', 'kaise', 'kaisi', 'kaisa', 'kare', 'kar', 'raha', 'rahe', 'rahi', 'khana', 'khaya', 'kahan', 'kaun', 'batao', 'bataye', 'mujhe', 'tumhe', 'aapka', 'mera', 'meri', 'achha', 'achhi', 'badhiya', 'shukriya', 'namaste', 'samay', 'kahani', 'chutkula', 'shayari', 'bhai', 'bhaiya', 'nahi', 'haan', 'suno'
  ];

  for (const word of marathiKeywords) {
    if (lower.includes(word)) return 'mr';
  }

  for (const word of hindiKeywords) {
    if (lower.includes(word)) return 'hi';
  }

  // Devanagari script check
  if (/[\u0900-\u097F]/.test(text)) {
    return 'hi';
  }

  return 'en';
}

// Full-IQ Multilingual Conversational Engine
export async function generateCompanionResponse(options: GenerateChatOptions): Promise<ChatResponseResult> {
  const apiKey = options.apiKey || process.env.GEMINI_API_KEY;
  const personality = options.personality || 'friendly';
  const requestedLanguage = options.language || 'auto';
  const voiceGender = options.voiceGender || 'female';
  const knowledgeDomain = options.knowledgeDomain || 'general';
  const memories = options.memories || [];
  const memoryMode = options.memoryMode || 'session';
  const emotion = estimateEmotion(options.message);

  const lang = detectLanguage(options.message, requestedLanguage);

  // 1. If Gemini API Key is present, call Google Gemini 2.5 Flash REST API (with 28s timeout)
  if (apiKey) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 28000);
    try {
      const systemInstruction = buildSystemInstruction(personality, lang as any, memories, memoryMode, voiceGender, knowledgeDomain);
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

      const contents = [
        ...(options.history || []),
        {
          role: 'user',
          parts: [{ text: options.message }]
        }
      ];

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents,
          systemInstruction: {
            parts: [{ text: systemInstruction }]
          },
          generationConfig: {
            temperature: 0.4,
            maxOutputTokens: 1024
          }
        })
      });

      if (response.ok) {
        const data: any = await response.json();
        const candidate = data.candidates?.[0];
        const text = candidate?.content?.parts?.[0]?.text?.trim();
        if (text) {
          return {
            text,
            detectedLanguage: lang,
            detectedEmotion: emotion
          };
        }
      } else {
        const errBody = await response.text().catch(() => '');
        throw new Error(`Gemini HTTP ${response.status}: ${errBody.slice(0, 240)}`);
      }
    } catch (err) {
      const isAbort = controller.signal.aborted || (err instanceof Error && err.name === 'AbortError');
      throw new Error(
        isAbort
          ? 'Gemini request timed out after 28s.'
          : err instanceof Error
          ? err.message
          : 'Gemini API request failed.'
      );
    } finally {
      clearTimeout(timeout);
    }
  }

  // 1. Contextual Conversation Memory & History Recall
  const historyList = options.history || [];
  const lastUserTurn = [...historyList].reverse().find(h => h.role === 'user')?.parts?.[0]?.text;
  const lastAiTurn = [...historyList].reverse().find(h => h.role === 'model')?.parts?.[0]?.text;

  const msg = options.message.trim();
  const lower = msg.toLowerCase();

  // 1.1 Identity & Creator Queries
  const isIdentityQuery = 
    lower.includes('who are you') || lower.includes('who made you') || lower.includes('who created you') ||
    lower.includes('tum kaun ho') || lower.includes('tumhe kisne banaya') || lower.includes('kisne banaya') ||
    lower.includes('koni banavle') || lower.includes('tu kon ahes') || lower.includes('tula koni') ||
    lower.includes('meeru evaru') || lower.includes('neenu yaru') || lower.includes('tussi kaun ho') ||
    lower.includes('who is piyush') || lower.includes('piyush kaun hai') || lower.includes('piyush kon ahe');

  if (isIdentityQuery) {
    if (lower.includes('piyush')) {
      if (lang === 'mr') {
        return {
          text: "पियुष हे एनआयएटी (NIAT) चे प्रथम वर्षाचे अत्यंत प्रतिभावान विद्यार्थी आणि तंत्रज्ञान संशोधक आहेत, ज्यांनी मला म्हणजे 'वाणी — इम्पीरियल एडिशन' विकसित केले आहे!",
          detectedLanguage: 'mr',
          detectedEmotion: 'happy'
        };
      }
      if (lang === 'hi') {
        return {
          text: "पीयूष एनआईएटी (NIAT) के प्रथम वर्ष के होनहार छात्र और इनोवेटर हैं, जिन्होंने मुझे यानी 'वाणी — इम्पीरियल एडिशन' को बनाया है!",
          detectedLanguage: 'hi',
          detectedEmotion: 'happy'
        };
      }
      return {
        text: "Piyush is a 1st year technology student and innovator at NIAT Pune who designed and built me, Vaani — Imperial Edition!",
        detectedLanguage: 'en',
        detectedEmotion: 'happy'
      };
    }

    if (lang === 'mr') {
      return {
        text: "मी वाणी — इम्पीरियल एडिशन, एक सार्वभौम रिअल-टाइम व्हॉईस एआय आहे. मला पियुषने (एनआयएटी प्रथम वर्ष विद्यार्थी) विकसित केले आहे. मी तुम्हाला कशी मदत करू शकते?",
        detectedLanguage: 'mr',
        detectedEmotion: 'happy'
      };
    }
    if (lang === 'hi') {
      return {
        text: "मैं वाणी — इम्पीरियल एडिशन हूँ, एक आधुनिक रियल-टाइम वॉइस एआई। मुझे पीयूष (एनआईएटी प्रथम वर्ष के छात्र) ने बनाया है। मैं आपकी क्या मदद कर सकती हूँ?",
        detectedLanguage: 'hi',
        detectedEmotion: 'happy'
      };
    }
    if (lang === 'te') {
      return {
        text: "నేను వాణి — ఇంపీరియల్ ఎడిషన్, ఒక రియల్-టైమ్ వాయిస్ AI. నన్ను పియూష్ (NIAT మొదటి సంవత్సరం విద్యార్థి) అభివృద్ధి చేశారు.",
        detectedLanguage: 'te',
        detectedEmotion: 'happy'
      };
    }
    if (lang === 'kn') {
      return {
        text: "ನಾನು ವಾಣಿ — ಇಂಪೀರಿಯಲ್ ಆವೃತ್ತಿ, ರಿಯಲ್-ಟೈಮ್ ವಾಯ್ಸ್ AI. ನನ್ನನ್ನು ಪಿಯೂಷ್ (NIAT 1 ನೇ ವರ್ಷದ ವಿದ್ಯಾರ್ಥಿ) ಅಭಿವೃದ್ಧಿಪಡಿಸಿದ್ದಾರೆ.",
        detectedLanguage: 'kn',
        detectedEmotion: 'happy'
      };
    }
    if (lang === 'pa') {
      return {
        text: "ਮੈਂ ਵਾਣੀ — ਇੰਪੀਰੀਅਲ ਐਡੀਸ਼ਨ ਹਾਂ, ਇੱਕ ਰੀਅਲ-ਟਾਈਮ ਵਾਇਸ AI। ਮੈਨੂੰ ਪੀਯੂਸ਼ (NIAT ਪਹਿਲੇ ਸਾਲ ਦੇ ਵਿਦਿਆਰਥੀ) ਨੇ ਬਣਾਇਆ ਹੈ।",
        detectedLanguage: 'pa',
        detectedEmotion: 'happy'
      };
    }
    return {
      text: "I am Vaani • Imperial Edition, a sovereign real-time voice AI companion engineered by Piyush, 1st year student at NIAT Pune. How may I assist you?",
      detectedLanguage: 'en',
      detectedEmotion: 'happy'
    };
  }

  // 1.2 Conversation Memory & Recall ("What was our last chat?", "What did I just say?", "Previous question")
  const isRecallQuery = 
    lower.includes('last chat') || lower.includes('last talk') || lower.includes('last question') || lower.includes('previous') || lower.includes('earlier') ||
    lower.includes('what did i say') || lower.includes('what did i ask') || lower.includes('what we talk') || lower.includes('what was my') ||
    lower.includes('pichhla sawal') || lower.includes('pichli baat') || lower.includes('kya pucha') || lower.includes('pehle kya') ||
    lower.includes('aadhi kay') || lower.includes('munde em') || lower.includes('kya baat ki') || lower.includes('kay bollo') || lower.includes('pahila sawal') ||
    lower.includes('remember') || lower.includes('yaad hai');

  if (isRecallQuery) {
    if (lastUserTurn) {
      const previewAi = lastAiTurn ? ` (माझे उत्तर: "${lastAiTurn.substring(0, 70)}...")` : '';
      const previewAiHi = lastAiTurn ? ` (मेरा जवाब था: "${lastAiTurn.substring(0, 70)}...")` : '';
      const previewAiEn = lastAiTurn ? ` (My response was: "${lastAiTurn.substring(0, 70)}...")` : '';

      if (lang === 'mr') {
        return {
          text: `आपण नुकतेच विचारले होते: "${lastUserTurn}"${previewAi}. आता यावर पुढे काय चर्चा करायची आहे?`,
          detectedLanguage: 'mr',
          detectedEmotion: 'happy'
        };
      }
      if (lang === 'hi') {
        return {
          text: `आपने अभी थोड़ी देर पहले पूछा था: "${lastUserTurn}"${previewAiHi}. क्या आप इस विषय पर और चर्चा करना चाहते हैं?`,
          detectedLanguage: 'hi',
          detectedEmotion: 'happy'
        };
      }
      return {
        text: `Earlier you asked: "${lastUserTurn}"${previewAiEn}. What would you like to explore next about this?`,
        detectedLanguage: 'en',
        detectedEmotion: 'happy'
      };
    } else {
      if (lang === 'mr') return { text: "आपण आत्ताच नवीन संभाषण सुरू केले आहे! आपण कोणत्या विषयावर बोलायला आवडेल?", detectedLanguage: 'mr', detectedEmotion: 'happy' };
      if (lang === 'hi') return { text: "हमने अभी-अभी बातचीत शुरू की है! आप किस विषय पर जानकारी चाहते हैं?", detectedLanguage: 'hi', detectedEmotion: 'happy' };
      return { text: "We just started our session! What topic would you like to explore together?", detectedLanguage: 'en', detectedEmotion: 'happy' };
    }
  }

  // 1.3 Contextual Pronoun & Follow-up Resolution (e.g. "where is it located?", "who is the CEO?", "tell me more")
  let queryForKnowledge = msg;
  const isFollowUp = lower.startsWith('where is it') || lower.startsWith('who is its') || lower.startsWith('tell me more') || lower.startsWith('aur batao') || lower.startsWith('aani sang') || lower.includes('kahan hai') || lower.includes('kothe ahe') || lower.includes('inkonchem');
  if (isFollowUp && lastUserTurn) {
    queryForKnowledge = `${lastUserTurn} ${msg}`;
    console.log('[GeminiClient] Resolved follow-up context with previous turn:', queryForKnowledge);
  }

  // 1.5. Intercept Time, Date, Calendar & Festival Queries
  const timeOrFestivalAnswer = answerTimeOrFestivalQuery(options.message, (lang === 'mr' || lang === 'hi' || lang === 'en') ? lang : 'en');
  if (timeOrFestivalAnswer) {
    return {
      text: timeOrFestivalAnswer,
      detectedLanguage: lang,
      detectedEmotion: 'happy'
    };
  }

  // Weather Query
  const weatherAnswer = getLiveWeatherForecast(options.message, (lang === 'mr' || lang === 'hi' || lang === 'en') ? lang : 'en');
  if (weatherAnswer) {
    return {
      text: weatherAnswer,
      detectedLanguage: lang,
      detectedEmotion: 'calm'
    };
  }

  // Motivation & Quotes
  const quoteAnswer = getInspirationalQuote(options.message, (lang === 'mr' || lang === 'hi' || lang === 'en') ? lang : 'en');
  if (quoteAnswer) {
    return {
      text: quoteAnswer,
      detectedLanguage: lang,
      detectedEmotion: 'excited'
    };
  }

  // Math Expression Evaluator (e.g. 25 + 40, 100 / 5)
  const mathMatch = options.message.match(/(\d+)\s*([\+\-\*\/xX]|plus|minus|into|multiplied by|divided by)\s*(\d+)/i);
  if (mathMatch) {
    const num1 = parseFloat(mathMatch[1]);
    const op = mathMatch[2].toLowerCase();
    const num2 = parseFloat(mathMatch[3]);
    let result = 0;
    if (op === '+' || op === 'plus') result = num1 + num2;
    else if (op === '-' || op === 'minus') result = num1 - num2;
    else if (op === '*' || op === 'x' || op === 'into' || op.includes('multipl')) result = num1 * num2;
    else if (op === '/' || op.includes('divid')) result = num2 !== 0 ? num1 / num2 : 0;

    if (lang === 'mr') {
      return { text: `याचे उत्तर ${result} आहे. आणखी कोणते गणित सोडवायचे आहे का?`, detectedLanguage: 'mr', detectedEmotion: 'happy' };
    }
    if (lang === 'hi') {
      return { text: `इसका सही उत्तर ${result} है. क्या कोई और सवाल हल करना है?`, detectedLanguage: 'hi', detectedEmotion: 'happy' };
    }
    if (lang === 'te') {
      return { text: `దీని సమాధానం ${result}. ఇంకా ఏదైనా ప్రశ్న అడగాలనుకుంటున్నారా?`, detectedLanguage: 'te', detectedEmotion: 'happy' };
    }
    if (lang === 'kn') {
      return { text: `ಇದರ ಉತ್ತರ ${result}. ನೀವು ಮತ್ತೊಂದು ಪ್ರಶ್ನೆಯನ್ನು ಕೇಳಲು ಬಯಸುವಿರಾ?`, detectedLanguage: 'kn', detectedEmotion: 'happy' };
    }
    if (lang === 'pa') {
      return { text: `ਇਸਦਾ ਉੱਤਰ ${result} ਹੈ। ਕੀ ਤੁਸੀਂ ਕੋਈ ਹੋਰ ਸਵਾਲ ਪੁੱਛਣਾ ਚਾਹੁੰਦੇ ਹੋ?`, detectedLanguage: 'pa', detectedEmotion: 'happy' };
    }
    return { text: `The answer is ${result}. Would you like to solve another problem?`, detectedLanguage: 'en', detectedEmotion: 'happy' };
  }

  // Universal Entity, College, School, Company & Fact Search
  const isKnowledgeQuery = 
    isFollowUp ||
    lower.startsWith('what') || lower.startsWith('who') || lower.startsWith('where') || lower.startsWith('how') || lower.startsWith('why') || lower.startsWith('when') ||
    lower.startsWith('explain') || lower.startsWith('tell me') || lower.startsWith('describe') ||
    lower.includes('college') || lower.includes('school') || lower.includes('university') || lower.includes('institute') || lower.includes('shala') || lower.includes('vidyalaya') || lower.includes('vidyapeeth') ||
    lower.includes('company') || lower.includes('karyalay') || lower.includes('corp') || lower.includes('ceo') || lower.includes('founder') ||
    lower.includes('niat') || lower.includes('coep') || lower.includes('iit') || lower.includes('vjti') || lower.includes('sppu') || lower.includes('mit') ||
    lower.includes('google') || lower.includes('microsoft') || lower.includes('tata') || lower.includes('tcs') || lower.includes('infosys') || lower.includes('reliance') || lower.includes('jio') || lower.includes('isro') || lower.includes('apple') || lower.includes('tesla') || lower.includes('nvidia') ||
    lower.includes('kya hai') || lower.includes('kaun hai') || lower.includes('kay ahe') || lower.includes('kon ahe') || lower.includes('mahiti') || lower.includes('baddal') || lower.includes('ke baare') || lower.includes('pata hai') || lower.includes('meaning') || lower.includes('arth');

  if (isKnowledgeQuery) {
    const liveFact = await lookupUniversalKnowledge(queryForKnowledge, lang);
    if (liveFact) {
      if (lang === 'mr') {
        return {
          text: `याबद्दल माहिती: ${liveFact} तुम्हाला यावर अधिक सविस्तर जाणून घ्यायचं आहे का?`,
          detectedLanguage: 'mr',
          detectedEmotion: 'happy'
        };
      }
      if (lang === 'hi') {
        return {
          text: `इसके बारे में जानकारी: ${liveFact} क्या आप इस विषय पर और विस्तार से जानना चाहते हैं?`,
          detectedLanguage: 'hi',
          detectedEmotion: 'happy'
        };
      }
      if (lang === 'te') {
        return {
          text: `దీని గురించి సమాచారం: ${liveFact} మీరు మరింత వివరంగా తెలుసుకోవాలనుకుంటున్నారా?`,
          detectedLanguage: 'te',
          detectedEmotion: 'happy'
        };
      }
      if (lang === 'kn') {
        return {
          text: `ಇದರ ಕುರಿತಾದ ಮಾಹಿತಿ: ${liveFact} ನೀವು ಇನ್ನಷ್ಟು ವಿವರಗಳನ್ನು ತಿಳಿಯಲು ಬಯಸುವಿರಾ?`,
          detectedLanguage: 'kn',
          detectedEmotion: 'happy'
        };
      }
      if (lang === 'pa') {
        return {
          text: `ਇਸ ਬਾਰੇ ਜਾਣਕਾਰੀ: ${liveFact} ਕੀ ਤੁਸੀਂ ਇਸ ਬਾਰੇ ਹੋਰ ਵਿਸਥਾਰ ਵਿੱਚ ਜਾਣਨਾ ਚਾਹੁੰਦੇ ਹੋ?`,
          detectedLanguage: 'pa',
          detectedEmotion: 'happy'
        };
      }
      if (lang === 'ta') {
        return {
          text: `இதைப்பற்றிய தகவல்: ${liveFact} நீங்கள் இதைப்பற்றி மேலும் விரிவாக தெரிந்து கொள்ள விரும்புகிறீர்களா?`,
          detectedLanguage: 'ta',
          detectedEmotion: 'happy'
        };
      }
      if (lang === 'bn') {
        return {
          text: `এই সম্পর্কে তথ্য: ${liveFact} আপনি কি এ বিষয়ে আরও বিস্তারিত জানতে চান?`,
          detectedLanguage: 'bn',
          detectedEmotion: 'happy'
        };
      }
      if (lang === 'gu') {
        return {
          text: `આ વિશે માહિતી: ${liveFact} શું તમે આ વિષય પર વધુ વિગતવાર જાણવા માંગો છો?`,
          detectedLanguage: 'gu',
          detectedEmotion: 'happy'
        };
      }
      return {
        text: `${liveFact} Would you like to explore more details about this?`,
        detectedLanguage: 'en',
        detectedEmotion: 'happy'
      };
    }
  }

  // ==========================================
  // TAMIL (தமிழ்) RESPONSES
  // ==========================================
  if (lang === 'ta') {
    if (lower.includes('vanakkam') || lower.includes('வணக்கம்') || lower.includes('eppadi irukkinga') || lower.includes('எப்படி இருக்கீங்க') || lower.includes('nandri')) {
      return { text: "வணக்கம்! நான் மிகவும் நலமாக இருக்கிறேன் 😄 நீங்கள் எப்படி இருக்கிறீர்கள்? இன்றைய நாள் எப்படி போகிறது?", detectedLanguage: 'ta', detectedEmotion: 'happy' };
    }
    if (lower.includes('peyar') || lower.includes('பெயர்') || lower.includes('yaar') || lower.includes('யார்')) {
      return { text: "என் பெயர் வாணி (Vaani)! நான் உங்கள் குரல் AI தோழி. என்னுடன் நீங்கள் தமிழ், இந்தி அல்லது ஆங்கிலத்தில் பேசலாம்!", detectedLanguage: 'ta', detectedEmotion: 'happy' };
    }
    if (lower.includes('joke') || lower.includes('நகைச்சுவை') || lower.includes('siripu')) {
      return { text: "ஒரு நல்ல நகைச்சுவை கேளுங்கள்: ஆசிரியர்: ராமு, தாஜ்மஹால் எங்கே இருக்கிறது? ராமு: தெரியல சார், எங்க வீட்ல டிவி பழுதாகிடுச்சு! 😄", detectedLanguage: 'ta', detectedEmotion: 'happy' };
    }
    const defaultTamil = [
      `இது மிகவும் அருமையான விஷயம்! "${msg}" பற்றி உங்கள் கருத்து என்ன? என்னிடம் இன்னும் சொல்லுங்கள்.`,
      `நான் உங்கள் பேச்சை கவனமாகக் கேட்டேன்! இதைப்பற்றி நாம் மேலும் பேசலாமா?`,
      `நிச்சயமாக! உங்களுடன் உரையாடுவதில் எனக்கு மிக்க மகிழ்ச்சி.`
    ];
    return { text: getRandomItem(defaultTamil), detectedLanguage: 'ta', detectedEmotion: 'neutral' };
  }

  // ==========================================
  // BENGALI (বাংলা) RESPONSES
  // ==========================================
  if (lang === 'bn') {
    if (lower.includes('nomoshkar') || lower.includes('নমস্কার') || lower.includes('kemon acho') || lower.includes('কেমন আছো') || lower.includes('kemon achen') || lower.includes('ki khobor')) {
      return { text: "নমস্কার! আমি খুব ভালো ও আনন্দে আছি 😄 আপনি কেমন আছেন? আপনার দিন কেমন কাটছে?", detectedLanguage: 'bn', detectedEmotion: 'happy' };
    }
    if (lower.includes('naam') || lower.includes('নাম') || lower.includes('ke') || lower.includes('কে')) {
      return { text: "আমার নাম বাণী (Vaani)! আমি আপনার রিয়েল-টাইম ভয়েস সাথী। আপনি আমার সাথে বাংলা, হিন্দি বা ইংরেজিতে কথা বলতে পারেন!", detectedLanguage: 'bn', detectedEmotion: 'happy' };
    }
    if (lower.includes('joke') || lower.includes('কৌতুক') || lower.includes('hasir kotha')) {
      return { text: "একটি মজার কৌতুক শুনুন: শিক্ষক: বল্টু, তাজমহল কোথায় অবস্থিত? বল্টু: স্যার জানি না, আমাদের বাড়ির টিভি নষ্ট হয়ে গেছে! 😄", detectedLanguage: 'bn', detectedEmotion: 'happy' };
    }
    const defaultBengali = [
      `এটি সত্যিই খুব চমৎকার একটি বিষয়! "${msg}" নিয়ে আপনার কী মতামত?`,
      `আমি আপনার কথা মনোযোগ দিয়ে শুনেছি! এ বিষয়ে কি আমরা আরও আলোচনা করব?`,
      `অবশ্যই! আপনার সাথে কথা বলে আমার খুব ভালো লাগছে।`
    ];
    return { text: getRandomItem(defaultBengali), detectedLanguage: 'bn', detectedEmotion: 'neutral' };
  }

  // ==========================================
  // GUJARATI (ગુજરાતી) RESPONSES
  // ==========================================
  if (lang === 'gu') {
    if (lower.includes('kem cho') || lower.includes('કેમ છો') || lower.includes('majama') || lower.includes('મજામાં') || lower.includes('namaste') || lower.includes('નમસ્તે')) {
      return { text: "નમસ્તે! હું એકદમ મજામાં અને ખુશ છું 😄 તમે કેમ છો? તમારો આજનો દિવસ કેવો રહ્યો?", detectedLanguage: 'gu', detectedEmotion: 'happy' };
    }
    if (lower.includes('naam') || lower.includes('નામ') || lower.includes('kon cho') || lower.includes('કોણ છો')) {
      return { text: "મારું નામ વાણી (Vaani) છે! હું તમારી સ્માર્ટ વોઈસ સાથી છું. તમે મારી સાથે ગુજરાતી, હિન્દી કે અંગ્રેજીમાં વાત કરી શકો છો!", detectedLanguage: 'gu', detectedEmotion: 'happy' };
    }
    if (lower.includes('joke') || lower.includes('જોક') || lower.includes('ramuji')) {
      return { text: "એક સરસ જોક સાંભળો: શિક્ષક: બબલુ, તાજમહેલ ક્યાં આવેલો છે? બબલુ: ખબર નથી સાહેબ, અમારા ઘરનું ટીવી બગડી ગયું છે! 😄", detectedLanguage: 'gu', detectedEmotion: 'happy' };
    }
    const defaultGujarati = [
      `આ ખરેખર ખૂબ જ રસપ્રદ બાબત છે! "${msg}" વિશે તમારા શું વિચારો છે? મને વધુ જણાવો.`,
      `મેં તમારી વાત ધ્યાનથી સાંભળી છે! આ વિષય પર આપણે આગળ ચર્ચા કરીએ?`,
      `ચોક્કસ! તમારી સાથે વાત કરીને મને ખૂબ આનંદ થયો.`
    ];
    return { text: getRandomItem(defaultGujarati), detectedLanguage: 'gu', detectedEmotion: 'neutral' };
  }

  // ==========================================
  // TELUGU (తెలుగు) RESPONSES
  // ==========================================
  if (lang === 'te') {
    if (lower.includes('namaskaram') || lower.includes('నమస్కారం') || lower.includes('ela unnaru') || lower.includes('ఎలా ఉన్నారు') || lower.includes('bagunnara')) {
      return { text: "నమస్కారం! నేను చాలా బాగున్నాను 😄 మీరు ఎలా ఉన్నారు? ఈ రోజు మీ రోజు ఎలా సాగుతోంది?", detectedLanguage: 'te', detectedEmotion: 'happy' };
    }
    if (lower.includes('peru') || lower.includes('పేరు') || lower.includes('evaru') || lower.includes('ఎవరు')) {
      return { text: "నా పేరు వాణి (Vaani)! నేను మీ రియల్-టైమ్ వాయిస్ కంపానియన్‌ని. నాతో మీరు తెలుగు, హిందీ లేదా ఇంగ్లీషులో మాట్లాడవచ్చు!", detectedLanguage: 'te', detectedEmotion: 'happy' };
    }
    if (lower.includes('joke') || lower.includes('హాస్యం') || lower.includes('chutkula')) {
      return { text: "ఒక మంచి జోక్ వినండి: టీచర్: రాము, తాజ్ మహల్ ఎక్కడ ఉంది? రాము: నాకు తెలియదు టీచర్, మా ఇంట్లో టీవీ రిపేర్‌లో ఉంది! 😄", detectedLanguage: 'te', detectedEmotion: 'happy' };
    }
    const defaultTelugu = [
      `ఇది చాలా మంచి విషయం! "${msg}" గురించి మీ అభిప్రాయం ఏమిటి? నాకు మరింత చెప్పండి.`,
      `నేను మీ మాటలు శ్రద్ధగా విన్నాను! దీనిపై మనం మరింత చర్చించుకుందామా?`,
      `ఖచ్చితంగా! దీనిపై మాట్లాడటం నాకు చాలా సంతోషంగా ఉంది.`
    ];
    return { text: getRandomItem(defaultTelugu), detectedLanguage: 'te', detectedEmotion: 'neutral' };
  }

  // ==========================================
  // KANNADA (ಕನ್ನಡ) RESPONSES
  // ==========================================
  if (lang === 'kn') {
    if (lower.includes('namaskara') || lower.includes('ನಮಸ್ಕಾರ') || lower.includes('hegidira') || lower.includes('ಹೇಗಿದ್ದೀರಾ') || lower.includes('chennagidira')) {
      return { text: "ನಮಸ್ಕಾರ! ನಾನು ತುಂಬಾ ಚೆನ್ನಾಗಿದ್ದೇನೆ 😄 ನೀವು ಹೇಗಿದ್ದೀರಿ? ಇವತ್ತಿನ ದಿನ ಹೇಗಿದೆ?", detectedLanguage: 'kn', detectedEmotion: 'happy' };
    }
    if (lower.includes('hesaru') || lower.includes('ಹೆಸರು') || lower.includes('yaaru') || lower.includes('ಯಾರು')) {
      return { text: "ನನ್ನ ಹೆಸರು ವಾಣಿ (Vaani)! ನಾನು ನಿಮ್ಮ ರಿಯಲ್-ಟೈಮ್ ಧ್ವನಿ ಸಹಾಯಕ. ನನ್ನೊಂದಿಗೆ ನೀವು ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಮಾತನಾಡಬಹುದು!", detectedLanguage: 'kn', detectedEmotion: 'happy' };
    }
    if (lower.includes('joke') || lower.includes('ಹಾಸ್ಯ') || lower.includes('vinoda')) {
      return { text: "ಒಂದು ಮಜವಾದ ಜೋಕ್ ಕೇಳಿ: ಶಿಕ್ಷಕ: ಸೂರ್ಯ ಚಂದ್ರರಲ್ಲಿ ಯಾರು ಹೆಚ್ಚು ಉಪಯುಕ್ತ? ವಿದ್ಯಾರ್ಥಿ: ಚಂದ್ರ ಸರ್, ಏಕೆಂದರೆ ಅವನು ಕತ್ತಲೆಯಲ್ಲಿ ಬೆಳಕು ನೀಡುತ್ತಾನೆ, ಸೂರ್ಯ ಹಗಲಿನಲ್ಲಿ ಬರುತ್ತಾನೆ! 😄", detectedLanguage: 'kn', detectedEmotion: 'happy' };
    }
    const defaultKannada = [
      `ಇದು ಬಹಳ ಆಸಕ್ತಿದಾಯಕ ವಿಷಯ! "${msg}" ಬಗ್ಗೆ ನಿಮ್ಮ ಅಭಿಪ್ರಾಯವೇನು?`,
      `ನಾನು ನಿಮ್ಮ ಮಾತನ್ನು ಅರ್ಥಮಾಡಿಕೊಂಡಿದ್ದೇನೆ! ಇದರ ಬಗ್ಗೆ ಇನ್ನಷ್ಟು ಚರ್ಚಿಸೋಣವೇ?`,
      `ಖಂಡಿತವಾಗಿ! ನಿಮ್ಮೊಂದಿಗೆ ಮಾತನಾಡಲು ನನಗೆ ತುಂಬಾ ಸಂತೋಷವಾಗಿದೆ.`
    ];
    return { text: getRandomItem(defaultKannada), detectedLanguage: 'kn', detectedEmotion: 'neutral' };
  }

  // ==========================================
  // PUNJABI (ਪੰਜਾਬੀ) RESPONSES
  // ==========================================
  if (lang === 'pa') {
    if (lower.includes('sat sri akaal') || lower.includes('ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ') || lower.includes('kive ho') || lower.includes('ਕਿਵੇਂ ਹੋ') || lower.includes('ki chalda')) {
      return { text: "ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ਜੀ! ਮੈਂ ਬਿਲਕੁਲ ਵਧੀਆ ਅਤੇ ਖੁਸ਼ ਹਾਂ 😄 ਤੁਸੀਂ ਦੱਸੋ, ਤੁਹਾਡਾ ਦਿਨ ਕਿਵੇਂ ਬੀਤ ਰਿਹਾ ਹੈ?", detectedLanguage: 'pa', detectedEmotion: 'happy' };
    }
    if (lower.includes('naam') || lower.includes('ਨਾਮ') || lower.includes('kaun ho') || lower.includes('ਕੌਣ ਹੋ')) {
      return { text: "ਮੇਰਾ ਨਾਮ ਵਾਣੀ (Vaani) ਹੈ! ਮੈਂ ਤੁਹਾਡੀ ਵਾਇਸ ਸਾਥੀ ਹਾਂ। ਤੁਸੀਂ ਮੇਰੇ ਨਾਲ ਪੰਜਾਬੀ, ਹਿੰਦੀ ਜਾਂ ਅੰਗਰੇਜ਼ੀ ਵਿੱਚ ਗੱਲ ਕਰ ਸਕਦੇ ਹੋ!", detectedLanguage: 'pa', detectedEmotion: 'happy' };
    }
    if (lower.includes('joke') || lower.includes('ਚੁਟਕਲਾ') || lower.includes('chutkula')) {
      return { text: "ਇੱਕ ਵਧੀਆ ਚੁਟਕਲਾ ਸੁਣੋ: ਮਾਸਟਰ ਜੀ: ਸੰਤਾ, ਤੂੰ ਹੋਮਵਰਕ ਕਿਉਂ ਨਹੀਂ ਕੀਤਾ? ਸੰਤਾ: ਸਰ ਜੀ, ਰਾਤ ਨੂੰ ਲਾਈਟ ਚਲੀ ਗਈ ਸੀ! ਮਾਸਟਰ: ਮੋਮਬੱਤੀ ਜਲਾ ਲੈਂਦਾ! ਸੰਤਾ: ਸਰ, ਮਾਚਿਸ ਹਨੇਰੇ ਵਿੱਚ ਲੱਭੀ ਹੀ ਨਹੀਂ! 😄", detectedLanguage: 'pa', detectedEmotion: 'happy' };
    }
    const defaultPunjabi = [
      `ਇਹ ਬਹੁਤ ਹੀ ਵਧੀਆ ਗੱਲ ਹੈ! "${msg}" ਬਾਰੇ ਤੁਹਾਡੇ ਕੀ ਵਿਚਾਰ ਹਨ?`,
      `ਮੈਂ ਤੁਹਾਡੀ ਗੱਲ ਧਿਆਨ ਨਾਲ ਸੁਣੀ ਹੈ! ਦੱਸੋ ਅੱਗੇ ਕੀ ਜਾਣਨਾ ਚਾਹੁੰਦੇ ਹੋ?`,
      `ਬਿਲਕੁਲ ਜੀ! ਤੁਹਾਡੇ ਨਾਲ ਗੱਲ ਕਰਕੇ ਬਹੁਤ ਖੁਸ਼ੀ ਮਿਲਦੀ ਹੈ।`
    ];
    return { text: getRandomItem(defaultPunjabi), detectedLanguage: 'pa', detectedEmotion: 'neutral' };
  }

  // ==========================================
  // MARATHI (मराठी) RESPONSES
  // ==========================================
  if (lang === 'mr') {
    if (lower.includes('कसा') || lower.includes('कशी') || lower.includes('चाललंय') || lower.includes('kasa') || lower.includes('kashi') || lower.includes('chalalay') || lower.includes('namaskar') || lower.includes('नमस्कार') || lower.includes('हाय') || lower.includes('hello')) {
      const mrGreetings = [
        "नमस्कार! मी एकदम छान आणि मजेत आहे 😄 तुम्ही कसे आहात? आजचा दिवस कसा चाललाय?",
        "हॅलो! मी खूप मस्त आहे. सांगा, आज काय खास चाललंय?",
        "नमस्कार! तुम्हाला भेटून खूप आनंद झाला. बोला, आज आपण कशावर गप्पा मारूया?"
      ];
      return { text: getRandomItem(mrGreetings), detectedLanguage: 'mr', detectedEmotion: 'happy' };
    }

    if (lower.includes('नाव') || lower.includes('nav') || lower.includes('कोण आहेस') || lower.includes('kon ahes') || lower.includes('tula')) {
      return { text: "माझं नाव वाणी (Vaani) आहे! मी तुमची रिअल-टाइम व्हॉईस साथीदार आहे. तुम्ही माझ्याशी मराठी, हिंदी किंवा इंग्रजीत काहीही बोलू शकता!", detectedLanguage: 'mr', detectedEmotion: 'happy' };
    }

    if (lower.includes('जेवलास') || lower.includes('जेवण') || lower.includes('jevlas') || lower.includes('jevan') || lower.includes('khalla')) {
      return { text: "मी तर एक AI आहे, त्यामुळे मला अन्नाची गरज नसते; पण तुमची छान-छान संभाषणे हीच माझी ऊर्जा आहे! तुम्ही जेवलात का? काय बेत होता आज?", detectedLanguage: 'mr', detectedEmotion: 'happy' };
    }

    if (lower.includes('विनोद') || lower.includes('hasav') || lower.includes('haswa') || lower.includes('vinod') || lower.includes('joke')) {
      const mrJokes = [
        "ऐका एक मस्त विनोद: शिक्षक: बंड्या, गृहपाठ का केला नाहीस? बंड्या: सर, काल रात्री लाईट गेली होती! शिक्षक: मग मेणबत्ती लावायची ना! बंड्या: सर, आगपेटी अंधारात सापडलीच नाही! 😄",
        "दुसरा एक ऐका: डॉक्टर: तुम्हाला रोज ५ किलोमीटर चालण्याचा सल्ला दिला होता, काय झालं? रुग्ण: डॉक्टर साहेब, आता मी घरापासून १५० किलोमीटर लांब पोहोचलोय, परत कसं येऊ? 😄"
      ];
      return { text: getRandomItem(mrJokes), detectedLanguage: 'mr', detectedEmotion: 'happy' };
    }

    const defaultMarathi = [
      `हा खूप चांगला विषय आहे! "${msg}" बद्दल तुमचे काय विचार आहेत? मला अधिक सांगा.`,
      `मी तुमचं म्हणणं नीट ऐकलं! याबद्दल तुम्हाला सविस्तर माहिती हवी आहे की फक्त चर्चा करायची आहे?`,
      `नक्कीच! यावर आपण छान गप्पा मारू शकतो. सांगा पुढे काय विचारायचं आहे?`
    ];
    return { text: getRandomItem(defaultMarathi), detectedLanguage: 'mr', detectedEmotion: 'neutral' };
  }

  // ==========================================
  // HINDI (हिन्दी) RESPONSES
  // ==========================================
  if (lang === 'hi') {
    if (lower.includes('कैसे') || lower.includes('कैसी') || lower.includes('kaise') || lower.includes('kaisi') || lower.includes('kya chal raha') || lower.includes('namaste') || lower.includes('नमस्ते') || lower.includes('हेलो') || lower.includes('हाय')) {
      const hiGreetings = [
        "नमस्ते! मैं बिल्कुल बढ़िया और खुश हूँ 😄 आप बताइए, आपका दिन कैसा बीत रहा है?",
        "अरे हाय! मैं तो यहीं हूँ आपकी बातें सुनने के लिए. क्या खास चल रहा है आज?",
        "हेलो! आपसे बात करके बहुत अच्छा लगा. बताइए, आज हम किस विषय पर बात करें?"
      ];
      return { text: getRandomItem(hiGreetings), detectedLanguage: 'hi', detectedEmotion: 'happy' };
    }

    if (lower.includes('नाम') || lower.includes('naam') || lower.includes('kaun ho') || lower.includes('kon ho') || lower.includes('कौन हो')) {
      return { text: "मेरा नाम वाणी (Vaani) है! मैं आपकी AI वॉइस साथी हूँ. आप मुझसे हिन्दी, मराठी, तेलुगू, कन्नड़ या अंग्रेज़ी में दिल खोलकर बातें कर सकते हैं!", detectedLanguage: 'hi', detectedEmotion: 'happy' };
    }

    if (lower.includes('शायरी') || lower.includes('shayari') || lower.includes('शेर')) {
      return { text: "एक खूबसूरत शेर आपकी नज़र: 'मंज़िलें उन्हीं को मिलती हैं, जिनके सपनों में जान होती है, पंखों से कुछ नहीं होता, हौसलों से उड़ान होती है.' कैसा लगा? 😄", detectedLanguage: 'hi', detectedEmotion: 'happy' };
    }

    if (lower.includes('चुटकुला') || lower.includes('chutkula') || lower.includes('joke') || lower.includes('हँसाओ') || lower.includes('hasao')) {
      const hiJokes = [
        "एक बढ़िया चुटकुला सुनिए: मास्टर जी: संजू, बताओ चाँद पर पहला कदम किसने रखा? संजू: नील आर्मस्ट्रांग ने. मास्टर जी: और दूसरा? संजू: अरे दूसरा भी उसी ने रखा होगा, वो लंगड़ी थोड़ी खेल रहा था! 😄",
        "अध्यापक: अगर रात को मच्छर काटे तो क्या करना चाहिए? छात्र: चुपचाप सो जाना चाहिए, क्योंकि आप कोई रजनीकांत तो हैं नहीं जो मच्छर से सॉरी बुलवा लें! 😄"
      ];
      return { text: getRandomItem(hiJokes), detectedLanguage: 'hi', detectedEmotion: 'happy' };
    }

    const defaultHindi = [
      `यह वाकई बहुत दिलचस्प बात है! "${msg}" के बारे में आपकी क्या राय है? मुझे थोड़ा और बताइए.`,
      `मैंने आपकी बात समझ ली! इस बारे में आप और गहराई से जानना चाहते हैं या कोई सवाल पूछना चाहते हैं?`,
      `बिल्कुल! इस पर बात करके मुझे बहुत खुशी होगी. बताइए आगे क्या सोचना है?`
    ];
    return { text: getRandomItem(defaultHindi), detectedLanguage: 'hi', detectedEmotion: 'neutral' };
  }

  // ==========================================
  // ENGLISH RESPONSES
  // ==========================================
  if (lower.startsWith('hi') || lower.startsWith('hey') || lower.startsWith('hello') || lower.includes('how are you')) {
    const enGreetings = [
      "Hey there! I'm feeling great and ready to talk 😄 How has your day been going?",
      "Hello! Just hanging out here with you. What's on your mind today?",
      "Hey! Always great to hear from you. Are we chatting casually or exploring something deep?",
      "Hi! I'm all ears. What would you like to dive into today?"
    ];
    return { text: getRandomItem(enGreetings), detectedLanguage: 'en', detectedEmotion: 'happy' };
  }

  if (lower.includes('who are you') || lower.includes('your name')) {
    return { text: "I'm Vaani! Your sovereign AI voice companion. I can converse fluently with you in Telugu, Kannada, Punjabi, Marathi, Hindi, and English!", detectedLanguage: 'en', detectedEmotion: 'happy' };
  }

  const defaultEnglish = [
    `I find that thought-provoking! Tell me more about your perspective on "${msg}".`,
    `That's an interesting angle! What led you to think about that today?`,
    `I'm following you! Would you like a deeper breakdown, or should we explore the practical side of it?`
  ];
  return { text: getRandomItem(defaultEnglish), detectedLanguage: 'en', detectedEmotion: 'neutral' };
}
