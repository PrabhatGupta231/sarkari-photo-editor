export interface HowToStep {
  stepNumber: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
}

export interface FaqItem {
  id: string;
  questionEn: string;
  questionHi: string;
  answerEn: string;
  answerHi: string;
}

export const HOW_TO_STEPS: HowToStep[] = [
  {
    stepNumber: '01',
    titleEn: 'Upload Photo or Signature',
    titleHi: 'फोटो या हस्ताक्षर अपलोड करें',
    descriptionEn:
      'Choose the Passport Photo or Signature tab and pick any JPG, PNG, or WEBP image from your phone or computer.',
    descriptionHi:
      'पासपोर्ट फोटो या हस्ताक्षर टैब चुनें और अपने मोबाइल या कंप्यूटर से JPG, PNG या WEBP फ़ाइल चुनें।',
  },
  {
    stepNumber: '02',
    titleEn: 'Select Exam Preset & Customize',
    titleHi: 'परीक्षा प्रीसेट चुनें व एडिट करें',
    descriptionEn:
      'Pick SSC, UPSC, Railway, UP Police/UPSSSC, IBPS, or Custom px/cm size. Add a Name & Date (DOP) white strip on photos, or use the Threshold slider to whiten signature paper.',
    descriptionHi:
      'SSC, UPSC, रेलवे, UP पुलिस/UPSSSC या IBPS प्रीसेट चुनें। फोटो पर नाम व तारीख (DOP) जोड़ें या हस्ताक्षर का बैकग्राउंड सफ़ेद करें।',
  },
  {
    stepNumber: '03',
    titleEn: 'Set Exact Target KB & Download JPG',
    titleHi: 'सटीक KB साइज सेट कर JPG डाउनलोड करें',
    descriptionEn:
      'Choose a target limit like 20 KB, 30 KB, or 50 KB. Our local binary-search compressor keeps your JPG strictly within limit for instant one-click download.',
    descriptionHi:
      '20 KB, 30 KB या 50 KB टारगेट चुनें और एक क्लिक में फॉर्म अपलोड के लिए तैयार JPG डाउनलोड करें।',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'privacy-client-side',
    questionEn: 'Are my photos or signatures uploaded to any server?',
    questionHi: 'क्या मेरे फोटो या हस्ताक्षर किसी सर्वर पर अपलोड होते हैं?',
    answerEn:
      'No. Sarkari Form Photo & Signature Editor runs 100% locally inside your browser using HTML5 Canvas. Your personal photos, signatures, candidate name, and date never leave your device.',
    answerHi:
      'नहीं। यह टूल 100% आपके ब्राउज़र (HTML5 Canvas) में लोकल चलता है। आपके फोटो, हस्ताक्षर या नाम कभी किसी सर्वर पर अपलोड या सेव नहीं होते।',
  },
  {
    id: 'name-and-dop-strip',
    questionEn: 'How do I add Candidate Name and Date of Photo (DOP) to a passport photo?',
    questionHi: 'पासपोर्ट फोटो के नीचे नाम और फोटो की तारीख (DOP) कैसे लिखें?',
    answerEn:
      'Upload your photo in the Passport Photo tab, enable the "Name & Date of Photo Strip" toggle, enter your name, and confirm the Date of Photo in DD-MM-YYYY format (automatically set to today). The tool draws a crisp white bottom strip with bold black text.',
    answerHi:
      'पासपोर्ट फोटो टैब में फोटो अपलोड करें, "नाम व दिनांक पट्टी" टॉगल चालू करें, अपना नाम लिखें और DD-MM-YYYY में तारीख (DOP) चुनें। फोटो के नीचे साफ़ सफ़ेद पट्टी पर काले अक्षरों में नाम व तारीख जुड़ जाएगी।',
  },
  {
    id: 'signature-white-background',
    questionEn: 'How do I make my signature paper background pure white without blurring the ink?',
    questionHi: 'हस्ताक्षर के पीछे के कागज़ को बिना स्याही धुंधली किए शुद्ध सफ़ेद कैसे करें?',
    answerEn:
      'Open the Signature tab, upload a photo of your signature taken on plain paper, crop out desk borders using Crop Box or Auto-Trim, and adjust the White Background Threshold and Ink Crispness sliders. Shadows turn pure white (#FFFFFF) while pen ink remains sharp.',
    answerHi:
      'हस्ताक्षर टैब में अपनी साइन की फोटो डालें, Crop या Auto-Trim से किनारा काटें और "सफ़ेदी थ्रेशोल्ड" तथा "स्याही गहराई" स्लाइडर एडजस्ट करें। इससे छाया हटकर बैकग्राउंड शुद्ध सफ़ेद और स्याही एकदम स्पष्ट हो जाती है।',
  },
  {
    id: 'exact-kb-compression',
    questionEn: 'How does the exact 20KB to 50KB photo and signature compressor work?',
    questionHi: 'फोटो या हस्ताक्षर का साइज ठीक 20KB से 50KB के अंदर कैसे आता है?',
    answerEn:
      'The built-in Exact KB Compressor runs a fast binary-search JPEG quality loop locally on HTML5 Canvas to pick the highest possible image quality whose exact byte size stays strictly at or under your chosen KB target (such as 20 KB, 30 KB, or 50 KB).',
    answerHi:
      'इसमें लगा बाइनरी-सर्च JPEG कंप्रेसर ब्राउज़र में ही सबसे उच्च क्वालिटी ढूँढता है ताकि फ़ाइल का साइज आपके चुने हुए टारगेट (जैसे 20 KB, 30 KB या 50 KB) से बिल्कुल ज़्यादा न हो।',
  },
  {
    id: 'exam-specs-dimensions',
    questionEn: 'What are the standard photo and signature dimensions for SSC, Railway, UP Police, UPSSSC, and IBPS?',
    questionHi: 'SSC, रेलवे, UP पुलिस, UPSSSC और IBPS के लिए फोटो व हस्ताक्षर का सही साइज़ क्या है?',
    answerEn:
      'SSC, UPSC, Railway, UP Police, and UPSSSC commonly require a 3.5 cm × 4.5 cm passport photo between 20 KB and 50 KB, while IBPS banking forms specify 4.5 cm × 3.5 cm (20–50 KB). Signatures are typically 4.0 × 2.0 cm, 3.5 × 1.5 cm, or 140 × 60 px between 10 KB and 20 KB.',
    answerHi:
      'SSC, UPSC, रेलवे, UP पुलिस और UPSSSC में सामान्यतः 3.5 × 4.5 सेमी (20–50 KB) फोटो और 10–20 KB हस्ताक्षर माँगे जाते हैं, जबकि IBPS में 4.5 × 3.5 सेमी फोटो व 140 × 60 px (10–20 KB) हस्ताक्षर का उपयोग होता है।',
  },
  {
    id: 'free-mobile-friendly',
    questionEn: 'Is this Sarkari Form Photo & Signature Editor free to use on mobile phones?',
    questionHi: 'क्या यह टूल मोबाइल पर भी पूरी तरह मुफ़्त और बिना वॉटरमार्क के काम करता है?',
    answerEn:
      'Yes, it is 100% free with zero watermarks, no signup, and full touch support for zooming, dragging, cropping, and downloading JPG files directly to Android, iPhone, and desktop devices.',
    answerHi:
      'हाँ, यह पूरी तरह मुफ़्त है—बिना किसी लॉगिन या वॉटरमार्क के। आप सीधे अपने Android, iPhone या कंप्यूटर पर ज़ूम, क्रॉप और JPG डाउनलोड कर सकते हैं।',
  },
];
