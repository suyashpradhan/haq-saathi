import { lt } from "@/domain/language";

/** The case screen's "how this works", shown until the family has said something. */
export const guide = {
  title: lt("यह कैसे काम करता है", "How this works"),
  intro: lt(
    "हादसे के बारे में अपने शब्दों में बताइए। हम देखते हैं कि कौन-से क़ानून परिवार को पैसा दे सकते हैं, सबसे पहले क्या करना है, और किससे क्या कहना है।",
    "Tell us about the accident in your own words. We work out which laws may give the family money, what to do first, and what to say.",
  ),
  steps: [
    {
      title: lt("बताइए क्या हुआ", "Tell what happened"),
      body: lt(
        "नीचे लिखिए, Wispr Flow से बोलिए, या माइक इस्तेमाल कीजिए। हिंदी, अंग्रेज़ी या दोनों मिलाकर।",
        "Type in the box, dictate with Wispr Flow, or use the microphone. Hindi, English or a mix.",
      ),
    },
    {
      title: lt("कुछ सवालों के जवाब दीजिए", "Answer a few questions"),
      body: lt(
        "हम एक बार में एक ही बात पूछते हैं, वही जिससे पैसा या कोई समय-सीमा बदलती है।",
        "We ask one thing at a time, only what changes the money or a deadline.",
      ),
    },
    {
      title: lt("देखिए परिवार का क्या हक़ है", "See what the family may be owed"),
      body: lt(
        "भारतीय क़ानून के सात नियम, हर एक की रक़म, समय-सीमा और कौन-सा दफ़्तर देता है।",
        "Seven rules in Indian law, each with its amount, its deadline and the office that pays.",
      ),
    },
    {
      title: lt("बोलने के लिए तैयार शब्द", "Know what to say"),
      body: lt(
        "थाने या अस्पताल के काउंटर पर कहने के लिए सही शब्द, दिखाने या सुनाने के लिए तैयार।",
        "The exact words for the police station or hospital desk, ready to show or play aloud.",
      ),
    },
  ],
  mentionTitle: lt("बताना काम आएगा", "Useful to mention"),
  mention: lt(
    "कब और कहाँ हुआ · कौन-सी गाड़ी थी, नंबर दिखा या नहीं · चोट कितनी है · कौन-सा अस्पताल · FIR हुई या नहीं",
    "When and where it happened · the vehicle, and any part of its number · how bad the injury is · which hospital · whether an FIR was filed",
  ),
  exampleLead: lt("शुरू कैसे करें, समझ नहीं आ रहा?", "Not sure how to start?"),
  playReply: lt("जवाब सुनिए", "Play reply"),
  conversation: lt("बातचीत", "Conversation"),
  owedTitle: lt("परिवार को क्या मिल सकता है", "What the family may be owed"),
};
