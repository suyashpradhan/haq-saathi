import { lt } from "@/domain/language";
import { FIRST_HOURS } from "@/rules/overview";

const { hospitalWithinHours: H, policeConfirmHours: P, farMonths: F } = FIRST_HOURS;

/** Landing page copy, English and Hindi. Figures come from src/rules only. */
export const landing = {
  independent: lt(
    "स्वतंत्र जानकारी सेवा · सरकारी वेबसाइट नहीं",
    "Independent information service · Not a government website",
  ),
  emergency: lt("आपातकाल 112 · मुफ़्त कानूनी मदद 15100", "Emergency 112 · Free legal aid 15100"),
  nav: {
    label: lt("इस पेज पर", "On this page"),
    problem: lt("समस्या", "The problem"),
    how: lt("कैसे काम करता है", "How it works"),
    rights: lt("7 हक़", "The 7 entitlements"),
    flow: lt("Wispr Flow", "Wispr Flow"),
  },
  start: lt("केस शुरू करें", "Start a case"),
  demo: lt("डेमो केस देखें", "Watch the demo case"),
  starting: lt("खुल रहा है…", "Opening…"),
  startFailed: lt(
    "केस नहीं खुला। इंटरनेट देखकर फिर कोशिश करें।",
    "Could not open a case. Check the connection and try again.",
  ),

  hero: {
    eyebrow: lt(
      "भारत में सड़क हादसे के बाद, परिवार के लिए",
      "For families after a road accident in India",
    ),
    title: lt(
      "कानून परिवार को पैसा और सुरक्षा देता है। ज़्यादातर परिवार उसे कभी ले नहीं पाते।",
      "The law already owes the family money and care. Most families never claim it.",
    ),
    body: lt(
      "हक़ साथी सुनता है कि क्या हुआ, हिंदी, अंग्रेज़ी, कन्नड़ या मिली-जुली भाषा में। फिर कुछ ही मिनट में बताता है कि 7 कानूनी हक़ में से कौन से लागू हैं, कितना पैसा, कौन देगा, और कौन सी समय-सीमा अभी चल रही है।",
      "Haq Saathi listens to what happened, in Hindi, English, Kannada or a mix of them. In minutes it shows which of 7 legal entitlements apply, how much, who pays, and which deadlines are already running.",
    ),
    demoNote: lt(
      "डेमो के लिए कोई चाबी या साइन-इन नहीं चाहिए।",
      "The demo needs no keys and no sign-in.",
    ),
    exampleTitle: lt("उदाहरण: डेमो केस", "Example: the demo case"),
    exampleStory: lt(
      "रमेश, 34, डिलीवरी राइडर। रात 9:40 बजे एक सफ़ेद ट्रक ने पीछे से टक्कर मारी और रुका नहीं। पैर टूटा।",
      "Ramesh, 34, a delivery rider. At 9:40 PM a white truck hit him from behind and did not stop. Broken leg.",
    ),
    exampleUrgent: lt(
      "सबसे ज़रूरी: आज ही FIR, ट्रक के आधे नंबर और गवाह के साथ",
      "Most urgent: an FIR today, with the partial truck number and the witness",
    ),
  },

  problem: {
    heading: lt("1. समस्या", "1. The problem"),
    intro: lt(
      "सड़क हादसे के बाद परिवार को 7 अलग नियमों के तहत पैसा मिल सकता है, और हर नियम का पैसा अलग दफ़्तर देता है: अस्पताल, पुलिस, SDM, बीमा कंपनी, बैंक, ट्रिब्यूनल। लगभग कोई उन्हें यह नहीं बताता।",
      "After a road accident, a family may be owed money under up to seven different rules, each paid by a different office: the hospital, police, the sub-divisional officer, an insurer, a bank, a tribunal. Almost nobody tells them.",
    ),
    sourceLabel: lt("स्रोत", "Source"),
  },

  hours: {
    heading: lt("2. पहले 72 घंटे क्यों तय करते हैं", "2. Why the first 72 hours decide it"),
    intro: lt(
      "समय-सीमा कागज़ हाथ में आने से पहले ही शुरू हो जाती है। पैसा अक्सर इन्हीं घंटों में हाथ से निकल जाता है।",
      "The deadlines start before the family holds a single document. This is when the money is usually lost.",
    ),
    steps: [
      {
        when: lt("0 घंटा", "Hour 0"),
        what: lt(
          "एक्सीडेंट। गवाह कुछ ही मिनट में चले जाते हैं।",
          "The accident. Witnesses leave within minutes.",
        ),
      },
      {
        when: lt(`${H} घंटे के अंदर`, `Within ${H} hours`),
        what: lt(
          "अस्पताल पहुँचना ज़रूरी, नहीं तो मुफ़्त इलाज का हक़ चला जाता है।",
          "Reach hospital, or the right to free treatment is lost.",
        ),
      },
      {
        when: lt(
          `${P.standard}–${P.lifeThreatening} घंटे`,
          `${P.standard}–${P.lifeThreatening} hours`,
        ),
        what: lt(
          "पुलिस को ऑनलाइन पुष्टि करनी होती है, नहीं तो केस छूट सकता है।",
          "Police must confirm on the system, or the case can drop.",
        ),
      },
      {
        when: lt("पहला दिन", "Day 1"),
        what: lt(
          "FIR में गाड़ी का ब्योरा और गवाह न लिखे जाएँ तो बाद के दावे कमज़ोर।",
          "An FIR without the vehicle details and the witness weakens every later claim.",
        ),
      },
      {
        when: lt(`${F} महीना`, `${F} month`),
        what: lt(
          "पुलिस First Accident Report क्लेम अधिकारी को भेजे।",
          "Police send the First Accident Report to the claims officer.",
        ),
      },
    ],
  },

  how: {
    heading: lt("3. हक़ साथी कैसे मदद करता है", "3. How Haq Saathi helps"),
    intro: lt(
      "अस्पताल के गलियारे में खड़े घबराए रिश्तेदार के लिए बना है, या उनके साथ बैठे हेल्प-डेस्क, कानूनी मदद या NGO साथी के लिए। कोई फ़ॉर्म नहीं, बस बोलिए।",
      "Built for a frightened relative in a hospital corridor, or the help-desk, legal aid or NGO worker sitting with them. No forms. Just speak.",
    ),
    parts: [
      {
        title: lt("बोलिए क्या हुआ", "Tell us what happened"),
        body: lt(
          "किसी भी भाषा में पूरी बात बोलिए। हर बात उन्हीं शब्दों के साथ रखी जाती है जिनसे वह आई।",
          "Speak the whole story in any language. Every fact keeps the exact words it came from.",
        ),
      },
      {
        title: lt("एक बार में एक सवाल", "One question at a time"),
        body: lt(
          "ऐप सिर्फ़ वही सवाल पूछता है जिससे सबसे ज़्यादा पैसा या सबसे ज़रूरी समय-सीमा बदलती है।",
          "It asks only the one missing fact that changes the most money or the most urgent deadline.",
        ),
      },
      {
        title: lt("आपका हक़", "What the family is owed"),
        body: lt(
          "हर हक़: पक्का, हो सकता है या लागू नहीं, रकम, कौन देगा, कौन से कागज़, और स्रोत।",
          "Each entitlement: confirmed, possible or not applicable, the amount, who pays, the papers, and the source.",
        ),
      },
      {
        title: lt("ये बोलिए", "Say this"),
        body: lt(
          "अस्पताल डेस्क और थाने पर बोलने की सटीक लाइनें, बड़े अक्षरों में और आवाज़ में।",
          "The exact lines to say at the hospital desk and the police station, in huge text and read aloud.",
        ),
      },
      {
        title: lt("गवाह", "Witness"),
        body: lt(
          "एक टैप में गवाह की बात रिकॉर्ड, समय और फ़िंगरप्रिंट के साथ। कभी बदली नहीं जाती।",
          "One tap records a bystander, timestamped and fingerprinted. Never edited.",
        ),
      },
      {
        title: lt("कागज़", "Papers"),
        body: lt(
          "भरे हुए क्लेम फ़ॉर्म, चेकलिस्ट और कानूनी मदद के लिए केस का सार, प्रिंट या WhatsApp के लिए तैयार।",
          "Pre-filled claim forms, checklists and a case summary for legal aid, ready to print or send on WhatsApp.",
        ),
      },
    ],
  },

  rights: {
    heading: lt("4. जिन 7 हक़ की जाँच होती है", "4. The 7 entitlements it checks"),
    intro: lt(
      "रकम और समय-सीमा एक तय नियम-इंजन से आती हैं, AI से नहीं। हर नियम के साथ उसका स्रोत है।",
      "Amounts and deadlines come from a fixed rules engine, never from the AI. Each rule carries its source.",
    ),
    cols: {
      name: lt("हक़", "Entitlement"),
      amount: lt("रकम", "Amount"),
      when: lt("कब लागू", "When it applies"),
      watch: lt("ध्यान रखें", "Watch out"),
      office: lt("कौन देता है", "Who pays"),
    },
    verify: lt("कानूनी मदद से पक्का करें", "Verify with legal aid"),
    checked: lt("आख़िरी जाँच", "Last checked"),
  },

  flow: {
    heading: lt("5. Wispr Flow से बोलिए", "5. Speak with Wispr Flow"),
    intro: lt(
      "हक़ साथी Wispr Flow के साथ बेहतरीन काम करता है। Flow आपकी बोली को साफ़ लिखे शब्दों में बदलता है, बेकार शब्द हटाता है और बीच की सुधार ('9 बजे, नहीं, 9:40') समझता है।",
      "Haq Saathi works best with Wispr Flow. Flow turns speech into clean written words, drops filler words and understands mid-sentence corrections ('9 baje, nahi, 9:40').",
    ),
    steps: [
      lt(
        "केस खोलें। बोलने वाला बॉक्स पहले से चुना होता है।",
        "Open a case. The speaking box is already selected.",
      ),
      lt(
        "अपने Wispr Flow शॉर्टकट को दबाकर रखें और अपनी भाषा में बोलें।",
        "Hold your Wispr Flow shortcut and speak in your own language.",
      ),
      lt(
        "छोड़ दें। Flow शब्द लिखता है और 2 सेकंड बाद हक़ साथी खुद भेज देता है।",
        "Let go. Flow types the words, and Haq Saathi sends them by itself after 2 seconds.",
      ),
    ],
    noFlow: lt(
      "Wispr Flow नहीं है? माइक बटन या टाइप करके भी चलता है।",
      "No Wispr Flow? The microphone button and typing work too.",
    ),
    getFlow: lt("Wispr Flow पाएँ", "Get Wispr Flow"),
    witnessNote: lt(
      "गवाह की रिकॉर्डिंग हमेशा माइक से होती है, ताकि असली आवाज़ का फ़िंगरप्रिंट बने।",
      "Witness accounts are always recorded with the microphone, so the fingerprint is of the real voice.",
    ),
  },

  trust: {
    heading: lt("6. भरोसे के लिए बना", "6. Built to be trusted"),
    points: [
      lt(
        "AI कभी पैसा, पात्रता या समय-सीमा तय नहीं करता। वह सिर्फ़ बातें समझता और लिखता है।",
        "The AI never decides money, eligibility or deadlines. It only understands and phrases.",
      ),
      lt(
        "हर बात के साथ वे सटीक शब्द रहते हैं जिनसे वह आई, और कम भरोसे वाली बात पर 'हाँ / नहीं' पूछा जाता है।",
        "Every fact keeps the exact words it came from; unsure facts are confirmed with Haan / Nahi.",
      ),
      lt(
        "आधार, बैंक खाता या कार्ड नंबर बोले जाएँ तो AI तक पहुँचने से पहले छिपा दिए जाते हैं।",
        "Aadhaar, bank and card numbers are masked before anything reaches the AI.",
      ),
      lt(
        "गवाह की रिकॉर्डिंग पर समय और SHA-256 फ़िंगरप्रिंट; कभी बदली नहीं जाती।",
        "Witness recordings are timestamped with a SHA-256 fingerprint and never edited.",
      ),
    ],
    disclaimer: lt(
      "यह जानकारी है, कानूनी सलाह नहीं। मुफ़्त कानूनी मदद: 15100।",
      "This is information, not legal advice. Free legal aid: 15100.",
    ),
  },

  final: {
    heading: lt("हादसा अभी हुआ है?", "Has an accident just happened?"),
    body: lt(
      "पहले 112 पर कॉल करें। फिर केस शुरू करें, हम एक-एक करके समझेंगे।",
      "Call 112 first. Then start a case and we will go through it one step at a time.",
    ),
  },

  footer: {
    built: lt(
      "Scaler x Wispr Flow हैकाथॉन के लिए बनाया गया",
      "Built for the Scaler x Wispr Flow hackathon",
    ),
    code: lt("सोर्स कोड", "Source code"),
  },
} as const;
