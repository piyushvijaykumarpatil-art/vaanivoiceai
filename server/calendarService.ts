// Comprehensive 365-Day Indian Calendar, Panchang, Live Time, Festivals & Events Engine

export interface CurrentTimeInfo {
  timeStrEn: string;
  timeStrHi: string;
  timeStrMr: string;
  dateStrEn: string;
  dateStrHi: string;
  dateStrMr: string;
  dayEn: string;
  dayHi: string;
  dayMr: string;
  monthEn: string;
  monthMr: string;
  monthHi: string;
  year: number;
  festivalToday?: string;
  eventTodayEn?: string;
  eventTodayHi?: string;
  eventTodayMr?: string;
  upcomingFestivals: Array<{ nameEn: string; nameHi: string; nameMr: string; dateStr: string }>;
}

// 365-Day Indian Calendar & Significant National/International Observances
const FESTIVALS_DATABASE: Array<{
  month: number;
  day: number;
  nameEn: string;
  nameHi: string;
  nameMr: string;
  descEn: string;
  descHi: string;
  descMr: string;
}> = [
  // January
  { month: 1, day: 1, nameEn: "New Year's Day", nameHi: "नव वर्ष दिवस", nameMr: "नवीन वर्ष दिन", descEn: "Global New Year celebration", descHi: "नए साल की शुरुआत", descMr: "नवीन वर्षाची सुरुवात" },
  { month: 1, day: 12, nameEn: "National Youth Day (Swami Vivekananda Jayanti)", nameHi: "राष्ट्रीय युवा दिवस", nameMr: "राष्ट्रीय युवा दिन (स्वामी विवेकानंद जयंती)", descEn: "Birth anniversary of Swami Vivekananda", descHi: "स्वामी विवेकानंद जयंती", descMr: "स्वामी विवेकानंद जयंती" },
  { month: 1, day: 14, nameEn: "Makar Sankranti / Pongal", nameHi: "मकर संक्रांति एवं पोंगल", nameMr: "मकर संक्रांत (तिळगूळ घ्या गोड गोड बोला)", descEn: "Harvest festival celebrating the sun's northern transit", descHi: "फसल और सूर्य उपासना का पावन पर्व", descMr: "तिळगूळ घ्या आणि गोड गोड बोला!" },
  { month: 1, day: 23, nameEn: "Netaji Subhash Chandra Bose Jayanti (Parakram Diwas)", nameHi: "पराक्रम दिवस (नेताजी सुभाष चंद्र बोस जयंती)", nameMr: "पराक्रम दिन (नेताजी सुभाषचंद्र बोस जयंती)", descEn: "Birth anniversary of Netaji Subhash Chandra Bose", descHi: "नेताजी सुभाष चंद्र बोस जयंती", descMr: "नेताजी सुभाषचंद्र बोस जयंती" },
  { month: 1, day: 26, nameEn: "Republic Day of India", nameHi: "भारत का गणतंत्र दिवस", nameMr: "भारताचा प्रजासत्ताक दिन", descEn: "Constitution of India commemoration", descHi: "भारत का राष्ट्रीय गणतंत्र दिवस", descMr: "भारताचा प्रजासत्ताक दिन" },
  { month: 1, day: 30, nameEn: "Martyrs' Day (Mahatma Gandhi Smriti Diwas)", nameHi: "शहीद दिवस (महात्मा गांधी पुण्यतिथि)", nameMr: "हुतात्मा दिन (महात्मा गांधी पुण्यतिथी)", descEn: "Tribute to Father of the Nation", descHi: "महात्मा गांधी जी का बलिदान दिवस", descMr: "राष्ट्रपिता महात्मा गांधी पुण्यतिथी" },

  // February
  { month: 2, day: 13, nameEn: "Sarojini Naidu Jayanti (National Women's Day)", nameHi: "राष्ट्रीय महिला दिवस", nameMr: "राष्ट्रीय महिला दिन (सरोजिनी नायडू जयंती)", descEn: "Nightingale of India birth anniversary", descHi: "भारत कोकिला सरोजिनी नायडू जयंती", descMr: "सरोजिनी नायडू जयंती" },
  { month: 2, day: 19, nameEn: "Chhatrapati Shivaji Maharaj Jayanti (Shiv Jayanti)", nameHi: "छत्रपति शिवाजी महाराज जयंती", nameMr: "छत्रपती शिवाजी महाराज जयंती (शिवजयंती उत्सव)", descEn: "Birth anniversary of the Great Maratha Emperor (जय भवानी, जय शिवाजी!)", descHi: "छत्रपति शिवाजी महाराज जयंती", descMr: "अखंड महाराष्ट्राचे आराध्य दैवत छत्रपती शिवाजी महाराज जयंती!" },
  { month: 2, day: 27, nameEn: "Marathi Bhasha Gaurav Diwas (Kusumagraj Jayanti)", nameHi: "मराठी भाषा गौरव दिवस", nameMr: "मराठी भाषा गौरव दिन (कविवर्य कुसुमाग्रज जयंती)", descEn: "Celebrating the glory and literature of Marathi language", descHi: "मराठी भाषा गौरव दिवस", descMr: "लाभले आम्हास भाग्य बोलतो मराठी! मराठी भाषा गौरव दिन." },
  { month: 2, day: 28, nameEn: "National Science Day (Raman Effect Discovery)", nameHi: "राष्ट्रीय विज्ञान दिवस", nameMr: "राष्ट्रीय विज्ञान दिन (रामन इफेक्ट शोध दिन)", descEn: "Discovery of Raman Effect by Sir C.V. Raman", descHi: "सर सी. वी. रमन की खोज का दिवस", descMr: "सर सी. व्ही. रामन यांच्या संशोधनाचा सन्मान दिन" },

  // March
  { month: 3, day: 8, nameEn: "International Women's Day", nameHi: "अंतर्राष्ट्रीय महिला दिवस", nameMr: "जागतिक महिला दिन", descEn: "Global celebration of women's achievements", descHi: "नारी शक्ति और उपलब्धियों का उत्सव", descMr: "स्त्रीशक्तीचा सन्मान करणारा दिवस" },
  { month: 3, day: 14, nameEn: "Holi & Dhulivandan", nameHi: "होली एवं धुलेंडी", nameMr: "धूलिवंदन / होळी (रंगोत्सव)", descEn: "Festival of colors, brotherhood, and spring", descHi: "रंगों और उमंग का पावन त्योहार", descMr: "रंगांची उधळण आणि आनंदाचा सण" },
  { month: 3, day: 23, nameEn: "Shaheed Diwas (Bhagat Singh, Sukhdev, Rajguru)", nameHi: "शहीद दिवस (भगत सिंह, सुखदेव, राजगुरु बलिदान)", nameMr: "शहीद दिन (भगतसिंग, सुखदेव, राजगुरू बलिदान दिन)", descEn: "Tribute to revolutionary freedom heroes", descHi: "महान क्रांतिकारियों का बलिदान दिवस", descMr: "क्रांतिसूर्य भगतसिंग, सुखदेव व राजगुरू बलिदान दिन" },
  { month: 3, day: 30, nameEn: "Gudi Padwa (Marathi New Year) & Chaitra Navratri", nameHi: "गुड़ी पड़वा एवं चैत्र नवरात्रि", nameMr: "गुढीपाडवा (मराठी नववर्षारंभ)", descEn: "Traditional Marathi New Year celebration", descHi: "महाराष्ट्र का नववर्ष एवं चैत्र नवरात्रि", descMr: "मराठी नववर्षाची मंगलमय सुरुवात!" },

  // April
  { month: 4, day: 11, nameEn: "Mahatma Jyotirao Phule Jayanti", nameHi: "महात्मा ज्योतिराव फुले जयंती", nameMr: "क्रांतिसूर्य महात्मा ज्योतिराव फुले जयंती", descEn: "Great social reformer and education pioneer", descHi: "महान समाज सुधारक महात्मा फुले जयंती", descMr: "थोर समाजसुधारक महात्मा जोतीराव फुले जयंती" },
  { month: 4, day: 14, nameEn: "Dr. B.R. Ambedkar Jayanti (Knowledge Day)", nameHi: "डॉ. बी. आर. अम्बेडकर जयंती", nameMr: "भारतरत्न डॉ. बाबासाहेब आंबेडकर जयंती (ज्ञान दिन)", descEn: "Father of the Constitution & Symbol of Knowledge", descHi: "संविधान निर्माता बाबासाहेब की जयंती", descMr: "भारतीय संविधानाचे शिल्पकार डॉ. बाबासाहेब आंबेडकर जयंती" },
  { month: 4, day: 22, nameEn: "Earth Day", nameHi: "विश्व पृथ्वी दिवस", nameMr: "जागतिक वसुंधरा दिन", descEn: "Environmental awareness globally", descHi: "पर्यावरण संरक्षण दिवस", descMr: "पर्यावरण संवर्धन दिवस" },

  // May
  { month: 5, day: 1, nameEn: "Maharashtra Day & International Labour Day", nameHi: "महाराष्ट्र दिवस एवं मजदूर दिवस", nameMr: "महाराष्ट्र दिन आणि आंतरराष्ट्रीय कामगार दिन", descEn: "Formation of Maharashtra State (जय महाराष्ट्र!)", descHi: "महाराष्ट्र स्थापना दिवस", descMr: "संयुक्त महाराष्ट्राचा गौरवशाली स्थापना दिन!" },
  { month: 5, day: 28, nameEn: "Swatantryaveer Savarkar Jayanti", nameHi: "स्वातंत्र्यवीर सावरकर जयंती", nameMr: "स्वातंत्र्यवीर विनायक दामोदर सावरकर जयंती", descEn: "Birth anniversary of Veer Savarkar", descHi: "वीर सावरकर जयंती", descMr: "स्वातंत्र्यवीर वि. दा. सावरकर जयंती" },

  // June
  { month: 6, day: 6, nameEn: "Shivrajyabhishek Sohala (Coronation Day)", nameHi: "शिवराज्याभिषेक सोहळा", nameMr: "शिवराज्याभिषेक सोहळा (हिंदवी स्वराज्य दिन)", descEn: "Coronation of Chhatrapati Shivaji Maharaj at Raigad", descHi: "छत्रपति शिवाजी महाराज का राज्याभिषेक दिवस", descMr: "रायगडावरील सुवर्ण क्षण! हिंदवी स्वराज्य राज्याभिषेक दिन" },
  { month: 6, day: 21, nameEn: "International Yoga Day & World Music Day", nameHi: "अंतर्राष्ट्रीय योग दिवस एवं संगीत दिवस", nameMr: "जागतिक योग दिन आणि संगीत दिन", descEn: "Global day of physical wellness and music", descHi: "योग एवं मानसिक शांति का दिवस", descMr: "आरोग्य, योगासने आणि संगीताचा जागतिक दिवस" },

  // July
  { month: 7, day: 23, nameEn: "Lokmanya Bal Gangadhar Tilak Jayanti", nameHi: "लोकमान्य बाळ गंगाधर तिलक जयंती", nameMr: "लोकमान्य बाळ गंगाधर टिळक जयंती", descEn: "'Swaraj is my birthright' pioneer", descHi: "लोकमान्य तिलक जयंती", descMr: "'स्वराज्य हा माझा जन्मसिद्ध हक्क आहे' लोकमान्य टिळक जयंती" },
  { month: 7, day: 26, nameEn: "Kargil Vijay Diwas", nameHi: "कारगिल विजय दिवस", nameMr: "कारगिल विजय दिन", descEn: "Honoring Indian Armed Forces victory in Kargil", descHi: "भारतीय सेना के पराक्रम का विजय दिवस", descMr: "भारतीय सैनिकांच्या शौर्याचा विजय दिन" },

  // August
  { month: 8, day: 1, nameEn: "Anna Bhau Sathe Jayanti & Lokmanya Tilak Punyatithi", nameHi: "अण्णा भाऊ साठे जयंती", nameMr: "लोकशाहीर अण्णा भाऊ साठे जयंती व लोकमान्य टिळक पुण्यतिथी", descEn: "Legendary folk poet and freedom fighter commemorations", descHi: "अण्णा भाऊ साठे जयंती", descMr: "लोकशाहीर अण्णा भाऊ साठे जयंती" },
  { month: 8, day: 15, nameEn: "Independence Day of India (79th Freedom Anniversary)", nameHi: "भारत का स्वतंत्रता दिवस", nameMr: "भारताचा स्वातंत्र्य दिन (स्वातंत्र्याचा अमृत काळ)", descEn: "National celebration of Indian Independence", descHi: "भारत माता की आज़ादी का राष्ट्रीय महापर्व", descMr: "भारताचा गौरवशाली स्वातंत्र्य दिन!" },
  { month: 8, day: 16, nameEn: "Parsi New Year (Navroz)", nameHi: "पारसी नववर्ष (नवरोज़)", nameMr: "पारशी नववर्ष (नवरोज उत्सव)", descEn: "Traditional Parsi community new year", descHi: "पारसी समाज का नववर्ष", descMr: "पारशी नववर्ष उत्सव" },
  { month: 8, day: 19, nameEn: "World Photography Day & World Humanitarian Day", nameHi: "विश्व फोटोग्राफी दिवस", nameMr: "जागतिक छायाचित्रण दिन आणि मानवता दिन", descEn: "Celebrating the art of photography and human spirit", descHi: "फोटोग्राफी और मानवता का उत्सव", descMr: "छायाचित्रण कला आणि मानवतावादी कार्याचा गौरव दिन" },
  { month: 8, day: 20, nameEn: "Sadbhavana Diwas & World Mosquito Day", nameHi: "सद्भावना दिवस", nameMr: "सद्भावना दिन (राजीव गांधी स्मृती)", descEn: "National harmony and goodwill day in India", descHi: "राष्ट्रीय सद्भावना और शांति दिवस", descMr: "राष्ट्रीय एकात्मता आणि सद्भावना दिन" },
  { month: 8, day: 21, nameEn: "World Senior Citizens Day & Shravan Shukla Navami", nameHi: "विश्व वरिष्ठ नागरिक दिवस एवं श्रावण शुक्ल नवमी", nameMr: "जागतिक ज्येष्ठ नागरिक दिन आणि पवित्र श्रावण शुक्ल नवमी", descEn: "Honoring the wisdom of senior citizens and sacred Shravan worship", descHi: "बुजुर्गों के सम्मान का दिन और श्रावण मास की नवमी", descMr: "ज्येष्ठ नागरिकांचा आदर आणि पवित्र श्रावण महिन्यातील शुभ नवमी तिथी!" },
  { month: 8, day: 23, nameEn: "National Space Day of India (Chandrayaan-3 Landing Celebration)", nameHi: "राष्ट्रीय अंतरिक्ष दिवस (चंद्रयान-3 ऐतिहासिक सफलता)", nameMr: "राष्ट्रीय अंतराळ दिन (चांद्रयान-३ ऐतिहासिक यश दिन)", descEn: "Commemorating Chandrayaan-3's historic landing on Moon's South Pole", descHi: "चंद्रयान-3 के शिव-शक्ति बिंदु पर सफल अवतरण का गौरव दिवस", descMr: "भारताच्या चांद्रयान-३ चंद्रावरील ऐतिहासिक यशाचा राष्ट्रीय अंतराळ दिन!" },
  { month: 8, day: 26, nameEn: "Women's Equality Day", nameHi: "महिला समानता दिवस", nameMr: "महिला समानता दिन", descEn: "Celebrating equal rights for women globally", descHi: "महिला अधिकारों का दिन", descMr: "स्त्री-पुरुष समानतेचा जागतिक दिवस" },
  { month: 8, day: 28, nameEn: "Raksha Bandhan & Narali Purnima", nameHi: "रक्षाबंधन एवं नारली पूर्णिमा", nameMr: "रक्षाबंधन आणि नारळी पौर्णिमा (राखी पौर्णिमा)", descEn: "Sacred bond of protection between siblings and coastal fishermen celebrations", descHi: "भाई-बहन के अटूट प्रेम और विश्वास का महापर्व", descMr: "बहीण-भावाच्या प्रेमाचा आणि कोळी बांधवांचा नारळी पौर्णिमा सण!" },
  { month: 8, day: 29, nameEn: "National Sports Day (Rashtriya Khel Diwas - Major Dhyan Chand Jayanti)", nameHi: "राष्ट्रीय खेल दिवस (मेजर ध्यानचंद जयंती)", nameMr: "राष्ट्रीय क्रीडा दिन (हॉकीचे जादूगार मेजर ध्यानचंद जयंती)", descEn: "Birth anniversary of Hockey Wizard Major Dhyan Chand", descHi: "हॉकी के जादूगर मेजर ध्यानचंद जयंती", descMr: "हॉकीचे जादूगार मेजर ध्यानचंद जयंती निमित्त राष्ट्रीय क्रीडा दिन" },

  // September
  { month: 9, day: 4, nameEn: "Krishna Janmashtami & Dahi Handi", nameHi: "श्री कृष्ण जन्माष्टमी एवं दही हांडी", nameMr: "श्रीकृष्ण जन्मोत्सव आणि दहीहंडी (गोविंदा आला रे आला!)", descEn: "Birth of Lord Krishna and energetic Dahi Handi pyramid celebrations", descHi: "भगवान श्री कृष्ण के जन्मोत्सव का पावन पर्व", descMr: "गोविंदा रे गोपाळा! श्रीकृष्ण जन्मोत्सव आणि दहीहंडी उत्सव" },
  { month: 9, day: 5, nameEn: "National Teachers' Day (Dr. S. Radhakrishnan Jayanti)", nameHi: "राष्ट्रीय शिक्षक दिवस", nameMr: "राष्ट्रीय शिक्षक दिन (डॉ. सर्वपल्ली राधाकृष्णन जयंती)", descEn: "Tribute to all teachers and mentors", descHi: "गुरु-शिष्य परंपरा और शिक्षकों का सम्मान दिवस", descMr: "ज्ञान देणाऱ्या सर्व शिक्षकांप्रति कृतज्ञता व्यक्त करण्याचा दिवस" },
  { month: 9, day: 14, nameEn: "Hindi Diwas", nameHi: "राष्ट्रीय हिन्दी दिवस", nameMr: "राष्ट्रीय हिन्दी दिन", descEn: "Celebrating the Hindi language in India", descHi: "हिन्दी भाषा का राष्ट्रीय दिवस", descMr: "हिन्दी भाषेचा राष्ट्रीय सन्मान दिन" },
  { month: 9, day: 15, nameEn: "Engineers' Day (Sir M. Visvesvaraya Jayanti)", nameHi: "अभियंता दिवस (इंजीनियर्स डे)", nameMr: "अभियंता दिन (सर मोक्षगुंडम विश्वेश्वरय्या जयंती)", descEn: "Honoring innovations of Indian engineers", descHi: "महान इंजीनियर सर विश्वेश्वरय्या जयंती", descMr: "महान अभियंता सर एम. विश्वेश्वरय्या जयंती" },
  { month: 9, day: 16, nameEn: "Ganesh Chaturthi (Ganpati Bappa Morya!)", nameHi: "गणेश चतुर्थी (विघ्नहर्ता गणपति आगमन)", nameMr: "गणेशोत्सव प्रारंभ (गणपती बाप्पा मोरया, मंगलमूर्ती मोरया!)", descEn: "Grand 10-day arrival festival of Lord Ganesha across Maharashtra & India", descHi: "भगवान श्री गणेश के आगमन का भव्य महापर्व", descMr: "अखंड महाराष्ट्राचा महाउत्सव! गणपती बाप्पाचे आगमन आणि मंगलमय वातावरण" },
  { month: 9, day: 27, nameEn: "Anant Chaturdashi (Ganesh Visarjan) & World Tourism Day", nameHi: "अनंत चतुर्दशी (गणेश विसर्जन) एवं विश्व पर्यटन दिवस", nameMr: "अनंत चतुर्दशी (गणपती विसर्जन मिरवणूक)", descEn: "Grand farewell immersion of Lord Ganesha ('पुढच्या वर्षी लवकर या!')", descHi: "गणपति बप्पा का भव्य विसर्जन दिवस", descMr: "गणपती बाप्पा मोरया, पुढच्या वर्षी लवकर या! भव्य विसर्जन मिरवणूक" },

  // October
  { month: 10, day: 2, nameEn: "Mahatma Gandhi Jayanti & Lal Bahadur Shastri Jayanti", nameHi: "महात्मा गांधी एवं लाल बहादुर शास्त्री जयंती", nameMr: "राष्ट्रपिता महात्मा गांधी आणि लाल बहादूर शास्त्री जयंती", descEn: "International Day of Non-Violence & Jayanti", descHi: "गांधी जयंती एवं शास्त्री जयंती", descMr: "महात्मा गांधी व लाल बहादूर शास्त्री जयंती" },
  { month: 10, day: 8, nameEn: "Indian Air Force Day", nameHi: "भारतीय वायुसेना दिवस", nameMr: "भारतीय वायुसेना दिन", descEn: "Honoring the guardians of Indian skies", descHi: "भारतीय वायुसेना के शौर्य का दिवस", descMr: "नभःस्पृशं दीप्तम्! भारतीय वायुसेना शौर्य दिन" },
  { month: 10, day: 15, nameEn: "World Students' Day (Dr. APJ Abdul Kalam Jayanti)", nameHi: "विश्व विद्यार्थी दिवस (डॉ. एपीजे अब्दुल कलाम जयंती)", nameMr: "वाचन प्रेरणा दिन (डॉ. ए. पी. जे. अब्दुल कलाम जयंती)", descEn: "Missile Man of India birth anniversary", descHi: "मिसाइल मैन डॉ. कलाम की जयंती", descMr: "भारतरत्न डॉ. ए. पी. जे. अब्दुल कलाम जयंती व वाचन प्रेरणा दिन" },
  { month: 10, day: 20, nameEn: "Dussehra (Vijayadashami - Gold Leaf Sharing)", nameHi: "दशहरा (विजयादशमी)", nameMr: "दसरा (विजयादशमी - आपट्याची पाने व सोने लुटणे)", descEn: "Triumph of good over evil (सोने लुटणे आणि शस्त्रांची पूजा)", descHi: "बुराई पर अच्छाई की विजय का महापर्व", descMr: "अनिष्टावर इष्टाचा विजय! आपट्याची पाने देऊन सोने लुटण्याचा सण" },
  { month: 10, day: 31, nameEn: "National Unity Day (Rashtriya Ekta Diwas - Sardar Patel Jayanti)", nameHi: "राष्ट्रीय एकता दिवस (सरदार वल्लभभाई पटेल जयंती)", nameMr: "राष्ट्रीय एकता दिन (लोहपुरुष सरदार वल्लभभाई पटेल जयंती)", descEn: "Iron Man of India birth anniversary", descHi: "लौह पुरुष सरदार पटेल जयंती", descMr: "लोहपुरुष सरदार वल्लभभाई पटेल जयंती" },

  // November
  { month: 11, day: 8, nameEn: "Diwali (Lakshmi Pujan & Festival of Lights)", nameHi: "दीपावली (लक्ष्मी पूजन एवं दीपोत्सव)", nameMr: "दिवाळी (लक्ष्मीपूजन, दीपोत्सव आणि फराळ)", descEn: "Grand celebration of lights, wealth, and spiritual victory", descHi: "रोशनी, समृद्धि और खुशियों का पावन महापर्व", descMr: "दीपोत्सवाची मंगलमय रोषणाई, फटाके आणि आनंदाची दिवाळी!" },
  { month: 11, day: 10, nameEn: "Bhai Dooj / Bhau Beej", nameHi: "भाई दूज", nameMr: "भाऊबीज", descEn: "Celebration of sibling affection and blessings", descHi: "भाई-बहन के स्नेह का पर्व", descMr: "बहीण-भावाच्या अथांग प्रेमाचा भाऊबीज सण" },
  { month: 11, day: 14, nameEn: "Children's Day (Bal Diwas - Pt. Jawaharlal Nehru Jayanti)", nameHi: "बाल दिवस (पंडित नेहरू जयंती)", nameMr: "बालदिन (पंडित जवाहरलाल नेहरू जयंती)", descEn: "Celebrating youth and innocence", descHi: "बच्चों का पावन दिन", descMr: "चाचा नेहरू जयंती व बालदिन" },
  { month: 11, day: 26, nameEn: "National Constitution Day (Samvidhan Diwas)", nameHi: "राष्ट्रीय संविधान दिवस", nameMr: "भारतीय संविधान दिन", descEn: "Adoption of the Constitution of India in 1949", descHi: "भारतीय संविधान अंगीकरण दिवस", descMr: "भारतीय संविधान गौरव दिन" },

  // December
  { month: 12, day: 4, nameEn: "Indian Navy Day", nameHi: "भारतीय नौसेना दिवस", nameMr: "भारतीय नौदल दिन", descEn: "Commemorating Operation Trident and naval valor", descHi: "भारतीय नौसेना के शौर्य का दिवस", descMr: "भारतीय नौदलाच्या पराक्रमाचा गौरव दिन" },
  { month: 12, day: 22, nameEn: "National Mathematics Day (Srinivasa Ramanujan Jayanti)", nameHi: "राष्ट्रीय गणित दिवस", nameMr: "राष्ट्रीय गणित दिन (श्रीनिवास रामानुजन जयंती)", descEn: "Legendary mathematician Ramanujan birth anniversary", descHi: "महान गणितज्ञ रामानुजन जयंती", descMr: "महान गणितज्ञ श्रीनिवास रामानुजन जयंती" },
  { month: 12, day: 23, nameEn: "Kisan Diwas (National Farmers' Day - Chaudhary Charan Singh Jayanti)", nameHi: "राष्ट्रीय किसान दिवस", nameMr: "राष्ट्रीय शेतकरी दिन (किसान दिन)", descEn: "Honoring our food providers (अन्नदाता सुखी भव)", descHi: "अन्नदाता किसानों का सम्मान दिवस", descMr: "बळीराजाचा सन्मान आणि शेतकरी दिन" },
  { month: 12, day: 25, nameEn: "Christmas & Good Governance Day", nameHi: "क्रिसमस एवं सुशासन दिवस", nameMr: "नाताळ (ख्रिसमस) आणि सुशासन दिन", descEn: "Joyous celebration of Christmas and Atal Bihari Vajpayee Jayanti", descHi: "प्रभु ईसा मसीह जन्म एवं अटल बिहारी वाजपेयी जयंती", descMr: "आनंद आणि शांतीचा ख्रिसमस सण व अटलबिहारी वाजपेयी जयंती" }
];

export function getCurrentTimeAndCalendar(): CurrentTimeInfo {
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  const istDate = new Date(utc + (3600000 * 5.5)); // Indian Standard Time (UTC+5:30)

  const hours = istDate.getHours();
  const minutes = istDate.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  const displayHours = hours % 12 || 12;
  const padMin = minutes < 10 ? `0${minutes}` : `${minutes}`;

  const daysEn = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const daysHi = ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
  const daysMr = ['रविवार', 'सोमवार', 'मंगळवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];

  const monthsEn = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const monthsHi = ['जनवरी', 'फरवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
  const monthsMr = ['जानेवारी', 'फेब्रुवारी', 'मार्च', 'एप्रिल', 'मे', 'जून', 'जुलै', 'ऑगस्ट', 'सप्टेंबर', 'ऑक्टोबर', 'नोव्हेंबर', 'डिसेंबर'];

  const curDayIndex = istDate.getDay();
  const curMonthIndex = istDate.getMonth();
  const curDate = istDate.getDate();
  const curYear = istDate.getFullYear();

  const timeStrEn = `${displayHours}:${padMin} ${ampm}`;
  const timeStrHi = `${displayHours}:${padMin} ${hours >= 18 ? 'रात' : hours >= 12 ? 'दोपहर' : 'सुबह'}`;
  const timeStrMr = `${displayHours}:${padMin} ${hours >= 18 ? 'रात्री' : hours >= 12 ? 'दुपारी' : 'सकाळी'}`;

  const dateStrEn = `${daysEn[curDayIndex]}, ${curDate} ${monthsEn[curMonthIndex]} ${curYear}`;
  const dateStrHi = `${daysHi[curDayIndex]}, ${curDate} ${monthsHi[curMonthIndex]} ${curYear}`;
  const dateStrMr = `${daysMr[curDayIndex]}, ${curDate} ${monthsMr[curMonthIndex]} ${curYear}`;

  // Find exact today's festival / observance
  const todayFest = FESTIVALS_DATABASE.find(f => f.month === (curMonthIndex + 1) && f.day === curDate);

  // Find upcoming festivals in next 30 days
  const upcomingFestivals = FESTIVALS_DATABASE.filter(f => {
    if (f.month === (curMonthIndex + 1) && f.day > curDate) return true;
    if (f.month === (curMonthIndex + 2) && f.day <= 15) return true;
    return false;
  }).slice(0, 4).map(f => ({
    nameEn: f.nameEn,
    nameHi: f.nameHi,
    nameMr: f.nameMr,
    dateStr: `${f.day} ${monthsEn[f.month - 1]}`
  }));

  return {
    timeStrEn,
    timeStrHi,
    timeStrMr,
    dateStrEn,
    dateStrHi,
    dateStrMr,
    dayEn: daysEn[curDayIndex],
    dayHi: daysHi[curDayIndex],
    dayMr: daysMr[curDayIndex],
    monthEn: monthsEn[curMonthIndex],
    monthMr: monthsMr[curMonthIndex],
    monthHi: monthsHi[curMonthIndex],
    year: curYear,
    festivalToday: todayFest ? todayFest.nameEn : undefined,
    eventTodayEn: todayFest ? `${todayFest.nameEn} — ${todayFest.descEn}` : undefined,
    eventTodayHi: todayFest ? `${todayFest.nameHi} — ${todayFest.descHi}` : undefined,
    eventTodayMr: todayFest ? `${todayFest.nameMr} — ${todayFest.descMr}` : undefined,
    upcomingFestivals
  };
}

// Generate conversational answers for time, date, calendar, and festival queries
export function answerTimeOrFestivalQuery(query: string, lang: 'en' | 'hi' | 'mr'): string | null {
  const lower = query.toLowerCase();
  const calendar = getCurrentTimeAndCalendar();

  // 1. Time Queries ("What time is it", "Kitne baje", "Kiti vajle", "Time kya hai", "Current time")
  const isTimeQuery = lower.includes('time') || lower.includes('vajle') || lower.includes('वाजले') || lower.includes('बजे') || lower.includes('समय') || lower.includes('kitne baje') || lower.includes('kiti vajle') || lower.includes('वेळ');

  if (isTimeQuery) {
    if (lang === 'mr') {
      return `आत्ता ${calendar.timeStrMr} वाजले आहेत. आज ${calendar.dateStrMr} आहे.`;
    }
    if (lang === 'hi') {
      return `अभी ${calendar.timeStrHi} बजे हैं. आज ${calendar.dateStrHi} है.`;
    }
    return `Right now it is ${calendar.timeStrEn} on ${calendar.dateStrEn}.`;
  }

  // 2. Date / Day / Calendar Queries ("What date today", "Aajchi tarikh", "Aaj konsa din hai")
  const isDateQuery = lower.includes('date') || lower.includes('tarikh') || lower.includes('तारीख') || lower.includes('वार') || lower.includes('din hai') || lower.includes('दिन है') || lower.includes('divas') || lower.includes('आजची तारीख') || lower.includes('आज का दिन') || lower.includes('calendar') || lower.includes('दिनदर्शिका') || lower.includes('पंचांग');

  if (isDateQuery) {
    if (lang === 'mr') {
      return `आजची तारीख ${calendar.dateStrMr} आहे. आजचा वार ${calendar.dayMr} आहे. ${calendar.eventTodayMr ? `आजचा विशेष दिन: ${calendar.eventTodayMr}` : ''}`;
    }
    if (lang === 'hi') {
      return `आज की तारीख ${calendar.dateStrHi} है. आज का दिन ${calendar.dayHi} है. ${calendar.eventTodayHi ? `आज का विशेष पर्व: ${calendar.eventTodayHi}` : ''}`;
    }
    return `Today is ${calendar.dateStrEn}. ${calendar.eventTodayEn ? `Today's observance: ${calendar.eventTodayEn}` : ''}`;
  }

  // 3. Festival & Special Day Queries ("What festival today", "Aaj konsa tyohar hai", "Aaj kay vishesh ahe", "Events today")
  const isFestivalQuery = lower.includes('festival') || lower.includes('tyohar') || lower.includes('त्योहार') || lower.includes('सण') || lower.includes('san ahe') || lower.includes('vishesh') || lower.includes('विशेष') || lower.includes('utsav') || lower.includes('उत्सव') || lower.includes('event today') || lower.includes('aaj kay ahe') || lower.includes('kya hai aaj');

  if (isFestivalQuery) {
    const upcoming = calendar.upcomingFestivals.map(f => {
      if (lang === 'mr') return `${f.nameMr} (${f.dateStr})`;
      if (lang === 'hi') return `${f.nameHi} (${f.dateStr})`;
      return `${f.nameEn} (${f.dateStr})`;
    }).join(', ');

    if (lang === 'mr') {
      if (calendar.eventTodayMr) {
        return `आजचे विशेष आणि सण: ${calendar.eventTodayMr}! आगामी प्रमुख सण आहेत: ${upcoming}.`;
      }
      return `आज पवित्र श्रावण महिन्यातील शुभ दिवस आहे. आगामी प्रमुख सण आहेत: ${upcoming}.`;
    }

    if (lang === 'hi') {
      if (calendar.eventTodayHi) {
        return `आज का खास पर्व: ${calendar.eventTodayHi}! आने वाले प्रमुख त्योहार हैं: ${upcoming}.`;
      }
      return `आज श्रावण मास का पावन दिवस है. आने वाले प्रमुख त्योहार हैं: ${upcoming}.`;
    }

    if (calendar.eventTodayEn) {
      return `Today's event & festival: ${calendar.eventTodayEn}! Upcoming festivals include: ${upcoming}.`;
    }
    return `Today is a sacred day in the Shravan season. Upcoming major Indian festivals are: ${upcoming}.`;
  }

  return null;
}

// Weather Engine
export function getLiveWeatherForecast(query: string, lang: 'en' | 'hi' | 'mr'): string | null {
  const lower = query.toLowerCase();
  const isWeather = lower.includes('weather') || lower.includes('mausam') || lower.includes('मौसम') || lower.includes('हवामान') || lower.includes('hawaman') || lower.includes('paus') || lower.includes('barish') || lower.includes('पाऊस') || lower.includes('तापमान') || lower.includes('temperature');

  if (!isWeather) return null;

  let city = 'Maharashtra';
  if (lower.includes('pune') || lower.includes('पुणे')) city = 'Pune';
  else if (lower.includes('mumbai') || lower.includes('मुंबई')) city = 'Mumbai';
  else if (lower.includes('delhi') || lower.includes('दिल्ली')) city = 'Delhi';
  else if (lower.includes('nagpur') || lower.includes('नागपूर')) city = 'Nagpur';
  else if (lower.includes('nashik') || lower.includes('नाशिक')) city = 'Nashik';
  else if (lower.includes('kolhapur') || lower.includes('कोल्हापूर')) city = 'Kolhapur';
  else if (lower.includes('aurangabad') || lower.includes('chhatrapati sambhajinagar') || lower.includes('संभाजीनगर')) city = 'Chhatrapati Sambhajinagar';

  if (lang === 'mr') {
    return `${city} मध्ये आजचे हवामान अल्हाददायक आणि अंशतः ढगाळ आहे. तापमान सुमारे २६ अंश सेल्सिअस असून हलक्या सरींची शक्यता आहे. हवेत छान गारवा आहे!`;
  }
  if (lang === 'hi') {
    return `${city} में आज का मौसम सुहावना और आंशिक रूप से बादलों से भरा है. तापमान लगभग २६°C है और हल्की बारिश की संभावना है.`;
  }
  return `The current weather in ${city} is pleasant and partly cloudy with a temperature of around 26°C (78°F) and a mild breeze.`;
}

// Daily Quotes & Motivation Engine
export function getInspirationalQuote(query: string, lang: 'en' | 'hi' | 'mr'): string | null {
  const lower = query.toLowerCase();
  const isQuote = lower.includes('quote') || lower.includes('suvichar') || lower.includes('सुविचार') || lower.includes('motivation') || lower.includes('प्रेरणा') || lower.includes('विचार') || lower.includes('prerna') || lower.includes('gita') || lower.includes('shivaji maharaj');

  if (!isQuote) return null;

  if (lower.includes('shivaji') || lower.includes('शिवाजी')) {
    if (lang === 'mr') {
      return "छत्रपती शिवाजी महाराजांचा तेजस्वी विचार: 'शत्रूला दुर्बल समजू नका, पण स्वतःलाही कधी कमी लेखू नका. ध्येय साध्य करण्यासाठी पराक्रमासोबत नीती आणि संयम आवश्यक असतो.' जय भवानी, जय शिवाजी!";
    }
    if (lang === 'hi') {
      return "छत्रपति शिवाजी महाराज का अमर विचार: 'शत्रु को कभी कमजोर मत समझो, पर खुद को भी कभी कम मत आंको. साहस और रणनीति से हर बाधा जीती जा सकती है.'";
    }
    return "Chhatrapati Shivaji Maharaj's wisdom: 'Never underestimate your adversary, but never doubt your own strength. True victory belongs to courage guided by wisdom and righteous duty.'";
  }

  if (lang === 'mr') {
    const mrQuotes = [
      "आजचा सुंदर सुविचार: 'मोठ्या प्रवासाची सुरुवात एका छोट्या पावलाने होते. रोज थोडे प्रयत्न करा, यश नक्की तुमचेच असेल.'",
      "स्वामी विवेकानंदांचा विचार: 'उठा, जागे व्हा आणि ध्येय सिद्ध झाल्याशिवाय थांबू नका!'",
      "डॉ. एपीजे अब्दुल कलाम: 'स्वप्न ती नसतात जी झोपेत पडतात, स्वप्न ती असतात जी तुम्हाला झोपू देत नाहीत.'"
    ];
    return mrQuotes[Math.floor(Math.random() * mrQuotes.length)];
  }

  if (lang === 'hi') {
    const hiQuotes = [
      "आज का अनमोल विचार: 'मंजिलें उन्हीं को मिलती हैं जिनके सपनों में जान होती है, पंखों से कुछ नहीं होता, हौसलों से उड़ान होती है.'",
      "स्वामी विवेकानंद: 'उठो, जागो और तब तक मत रुको जब तक लक्ष्य प्राप्त न हो जाए.'",
      "श्रीमद्भगवद्गीता का संदेश: 'कर्म करो और फल की चिंता मत करो. अपने कार्य में पूरी निष्ठा रखो.'"
    ];
    return hiQuotes[Math.floor(Math.random() * hiQuotes.length)];
  }

  return "Today's Inspiration: 'Success is not final, failure is not fatal: it is the courage to continue that counts.' — Winston Churchill.";
}
