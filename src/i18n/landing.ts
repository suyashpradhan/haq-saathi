import { lt } from "@/domain/language";

/** The one page's copy, English and Hindi. */
export const landing = {
  eyebrow: lt("भारत में सड़क हादसे के बाद", "After a road accident in India"),
  title: lt(
    "सड़क हादसा हुआ है? देखिए परिवार का क्या हक़ है।",
    "Road accident? See what the family is owed.",
  ),
  body: lt(
    "जो हुआ, अपने शब्दों में लिखिए। हम बताएँगे कि सबसे पहले क्या करना है, कानून कौन-सा पैसा दे सकता है, और थाने में क्या कहना है।",
    "Write what happened, in your own words. We show what to do first, what money the law may give, and what to say at the police station.",
  ),
  label: lt("क्या हुआ?", "What happened?"),
  placeholder: lt(
    "जैसे: कल रात 9:40 बजे होसुर रोड पर एक ट्रक ने मेरे पति को टक्कर मारी और भाग गया। उनकी टांग टूट गई है…",
    "For example: Last night at 9:40 a truck hit my husband on Hosur Road and did not stop. His leg is broken…",
  ),
  hint: lt(
    "बताइए: कब और कहाँ हुआ, कौन-सी गाड़ी थी (नंबर का कोई हिस्सा भी), चोट कितनी है, कब अस्पताल पहुँचे, FIR हुई या नहीं। हिंदी, अंग्रेज़ी या दोनों मिलाकर। Wispr Flow से बोलकर भी लिख सकते हैं।",
    "Mention when and where, the vehicle (even part of its number), the injury, when they reached hospital, and whether an FIR was filed. Hindi, English or a mix. You can also dictate with Wispr Flow.",
  ),
  submit: lt("देखिए क्या हक़ बनता है", "Show what the family is owed"),
  example: lt("एक उदाहरण इस्तेमाल करें", "Use an example story"),
  empty: lt("पहले बताइए कि क्या हुआ।", "First, write what happened."),

  back: lt("कहानी बदलें", "Edit the story"),
  yourStory: lt("आपकी कहानी", "Your story"),
  nothingTitle: lt("कहानी में ज़रूरी बातें नहीं मिलीं", "We could not find the details we need"),
  nothingBody: lt(
    "यह शुरुआती रूप है और कुछ आम शब्द ही समझता है। कब और कहाँ हुआ, गाड़ी, चोट और अस्पताल के बारे में लिखकर फिर कोशिश करें, या उदाहरण देखें।",
    "This early version understands only common phrases. Add when and where it happened, the vehicle, the injury and the hospital, then try again, or use the example.",
  ),
  understood: lt("कहानी से {n} बातें समझीं।", "We picked up {n} details from the story."),

  footer: lt(
    "जानकारी है, कानूनी सलाह नहीं · स्वतंत्र सेवा, सरकारी वेबसाइट नहीं · आपातकाल 112 · मुफ़्त कानूनी मदद 15100",
    "Information, not legal advice · Independent, not a government website · Emergency 112 · Free legal aid 15100",
  ),
};
