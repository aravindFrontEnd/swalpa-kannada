import type { Card } from "./topics.ts";
const sheet = `ಸೇಬು|sebu|Apple|ஆப்பிள்|सेब|ആപ്പിൾ
ಬಾಳೆಹಣ್ಣು|baalehannu|Banana|வாழைப்பழம்|केला|വാഴപ്പഴം
ದ್ರಾಕ್ಷಿ|draakshi|Grapes|திராட்சை|अंगूर|മുന്തിരി
ಕಿತ್ತಳೆ ಹಣ್ಣು|kittale hannu|Orange fruit|ஆரஞ்சுப் பழம்|संतरा|ഓറഞ്ച്
ಮಾವಿನಹಣ್ಣು|maavinahannu|Mango|மாம்பழம்|आम|മാങ്ങ
ಸ್ಟ್ರಾಬೆರಿ|strawberry|Strawberry|ஸ்ட்ராபெரி|स्ट्रॉबेरी|സ്ട്രോബെറി
ಅನಾನಸ್|anaanas|Pineapple|அன்னாசி|अनानास|കൈതച്ചക്ക
ಕಲ್ಲಂಗಡಿ|kallangadi|Watermelon|தர்பூசணி|तरबूज|തണ്ണിമത്തൻ
ಪರಂಗಿಹಣ್ಣು|parangihannu|Papaya|பப்பாளி|पपीता|പപ്പായ
ದಾಳಿಂಬೆ|daalimbe|Pomegranate|மாதுளை|अनार|മാതളം
ಪಿಯರ್ ಹಣ್ಣು|piyar hannu|Pear|பேரிக்காய்|नाशपाती|പിയർ
ನಿಂಬೆಹಣ್ಣು|nimbehannu|Lemon|எலுமிச்சை|नींबू|നാരങ്ങ
ಟೊಮೇಟೊ|tometo|Tomato|தக்காளி|टमाटर|തക്കാളി
ಸೌತೆಕಾಯಿ|sautekaayi|Cucumber|வெள்ளரிக்காய்|खीरा|വെള്ളരിക്ക
ಬ್ರೊಕೊಲಿ|brokoli|Broccoli|ப்ரோக்கோலி|ब्रोकली|ബ്രോക്കോളി
ಬೆಳ್ಳುಳ್ಳಿ|bellulli|Garlic|பூண்டு|लहसुन|വെളുത്തുള്ളി
ಹಸಿಮೆಣಸಿನಕಾಯಿ|hasimenasinakaayi|Green chili|பச்சை மிளகாய்|हरी मिर्च|പച്ചമുളക്
ಕುಂಬಳಕಾಯಿ|kumbalakaayi|Pumpkin|பூசணி|कद्दू|മത്തങ്ങ
ಶುಂಠಿ|shunthi|Ginger|இஞ்சி|अदरक|ഇഞ്ചി
ಮೆಕ್ಕೆಜೋಳ|mekkejola|Corn|மக்காச்சோளம்|मक्का|ചോളം
ಬಟಾಣಿ|bataani|Peas|பட்டாணி|मटर|പട്ടാണി
ಬೀಟ್ರೂಟ್|beetroot|Beetroot|பீட்ரூட்|चुकंदर|ബീറ്റ്റൂട്ട്
ಹೂಕೋಸು|hookosu|Cauliflower|காலிஃபிளவர்|फूलगोभी|കോളിഫ്ലവർ
ಆಲೂಗಡ್ಡೆ|aalugadde|Potato|உருளைக்கிழங்கு|आलू|ഉരുളക്കിഴങ്ങ്
ಗುಲಾಬಿ ಹೂವು|gulaabi hoovu|Rose|ரோஜா|गुलाब|റോസാപ്പൂവ്
ಸೂರ್ಯಕಾಂತಿ|sooryakaanti|Sunflower|சூரியகாந்தி|सूरजमुखी|സൂര്യകാന്തി
ಕಮಲ|kamala|Lotus|தாமரை|कमल|താമര
ದಾಸವಾಳ|daasavaala|Hibiscus|செம்பருத்தி|गुड़हल|ചെമ്പരത്തി
ಮಲ್ಲಿಗೆ|mallige|Jasmine|மல்லிகை|चमेली|മുല്ല
ಚೆಂಡು ಹೂವು|chendu hoovu|Marigold|சாமந்தி|गेंदा|ചെണ്ടുമല്ലി
ಚಿಟ್ಟೆ|chitte|Butterfly|பட்டாம்பூச்சி|तितली|ചിത്രശലഭം
ಇರುವೆ|iruve|Ant|எறும்பு|चींटी|ഉറുമ്പ്
ಜೇನುನೊಣ|jenunona|Honeybee|தேனீ|मधुमक्खी|തേനീച്ച
ಗುಲಗಂಜಿ ಹುಳು|gulaganji hulu|Ladybird|பொறிவண்டு|लेडीबर्ड|പൊട്ടുവണ്ട്
ತುಂಬಿ|tumbi|Dragonfly|தட்டான்|व्याध पतंग|തുമ്പി
ಮಿಡತೆ|midate|Grasshopper|வெட்டுக்கிளி|टिड्डा|പുൽച്ചാടി
ಆಟೋ|auto|Auto rickshaw|ஆட்டோ|ऑटो|ഓട്ടോ
ಬಸ್|bas|Bus|பேருந்து|बस|ബസ്
ಸೈಕಲ್|saikal|Bicycle|மிதிவண்டி|साइकिल|സൈക്കിൾ
ಕಾರು|kaaru|Car|கார்|कार|കാർ
ಬೈಕ್|bike|Motorbike|பைக்|मोटरसाइकिल|ബൈക്ക്
ಮೆಟ್ರೋ|metro|Metro|மெட்ரோ|मेट्रो|മെട്രോ
ವಿಮಾನ|vimaana|Airplane|விமானம்|विमान|വിമാനം
ದೋಣಿ|doni|Boat|படகு|नाव|വള്ളം
ಟ್ರ್ಯಾಕ್ಟರ್|tractor|Tractor|டிராக்டர்|ट्रैक्टर|ട്രാക്ടർ
ಆಂಬುಲೆನ್ಸ್|ambulance|Ambulance|ஆம்புலன்ஸ்|एम्बुलेंस|ആംബുലൻസ്
ಲಾರಿ|laari|Truck|லாரி|ट्रक|ലോറി
ಹೆಲಿಕಾಪ್ಟರ್|helicopter|Helicopter|ஹெலிகாப்டர்|हेलीकॉप्टर|ഹെലികോപ്റ്റർ
ಕಾಫಿ|kaafi|Coffee|காபி|कॉफ़ी|കാപ്പി
ದೋಸೆ|dose|Dosa|தோசை|डोसा|ദോശ
ಇಡ್ಲಿ|idli|Idli|இட்லி|इडली|ഇഡലി
ವಡೆ|vade|Vada|வடை|वड़ा|വട
ಅನ್ನ|anna|Cooked rice|சோறு|पका चावल|ചോറ്
ಚಪಾತಿ|chapaati|Chapati|சப்பாத்தி|चपाती|ചപ്പാത്തി
ಹಾಲು|haalu|Milk|பால்|दूध|പാൽ
ನೀರು|neeru|Water|தண்ணீர்|पानी|വെള്ളം
ಚಹಾ|chahaa|Tea|தேநீர்|चाय|ചായ
ಮೊಸರು|mosaru|Curd|தயிர்|दही|തൈര്
ಬ್ರೆಡ್|bread|Bread|ரொட்டி|ब्रेड|ബ്രെഡ്
ಮೊಟ್ಟೆ|motte|Egg|முட்டை|अंडा|മുട്ട
ಚಮಚ|chamacha|Spoon|கரண்டி|चम्मच|സ്പൂൺ
ಮುಳ್ಳುಚಮಚ|mulluchamacha|Fork|முள்கரண்டி|काँटा|ഫോർക്ക്
ಚಾಕು|chaaku|Knife|கத்தி|चाकू|കത്തി
ತಟ್ಟೆ|tatte|Plate|தட்டு|थाली|തട്ട്
ಪಾತ್ರೆ|paatre|Pot|பாத்திரம்|बर्तन|പാത്രം
ಬಾಣಲೆ|baanale|Pan|வாணலி|कड़ाही|ചീനച്ചട്ടി
ಏಡಿ|edi|Crab|நண்டு|केकड़ा|ഞണ്ട്
ಡಾಲ್ಫಿನ್|dolphin|Dolphin|டால்பின்|डॉल्फ़िन|ഡോൾഫിൻ
ತಿಮಿಂಗಿಲ|timingila|Whale|திமிங்கிலம்|व्हेल|തിമിംഗലം
ಶಾರ್ಕ್|shark|Shark|சுறா|शार्क|സ്രാവ്
ಆಕ್ಟೋಪಸ್|octopus|Octopus|ஆக்டோபஸ்|ऑक्टोपस|നീരാളി
ಕಡಲಾಮೆ|kadalaame|Sea turtle|கடல் ஆமை|समुद्री कछुआ|കടലാമ`;
export const gallery: Card[] = sheet
  .split("\n")
  .map((s, i) => ({ row: s.split("|"), art: "/gallery/" + i + ".webp" }));
export const additions = [
  ["Fruits|பழங்கள்|फल|പഴങ്ങൾ", 0, 12],
  ["Fresh produce|காய்கறிகள்|ताज़ी सब्ज़ियाँ|പച്ചക്കറികൾ", 12, 24],
  ["Flowers|மலர்கள்|फूल|പൂക്കൾ", 24, 30],
  ["Insects|பூச்சிகள்|कीड़े|പ്രാണികൾ", 30, 36],
  ["Vehicles|வாகனங்கள்|वाहन|വാഹനങ്ങൾ", 36, 48],
  ["Food & drinks|உணவுகள்|खाना पीना|ഭക്ഷണപാനീയങ്ങൾ", 48, 60],
  ["Kitchen|சமையலறை|रसोई|അടുക്കള", 60, 66],
  ["Sea life|கடல் உயிரினங்கள்|समुद्री जीव|കടൽജീവികൾ", 66, 72],
].map(([title, a, b]) => ({
  title: String(title),
  cards: gallery.slice(+a, +b),
}));
