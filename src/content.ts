const rows = (s: string) => s.split("\n").map((x) => x.split("|"));
export const words = rows(`ಸ್ವಲ್ಪ|Swalpa|A little|கொஞ்சம்|थोड़ा|കുറച്ച്
ನಮಸ್ಕಾರ|Namaskaara|Hello|வணக்கம்|नमस्ते|നമസ്കാരം
ಕಾಫಿ|Kaafi|Coffee|காபி|कॉफ़ी|കാപ്പി
ನೀರು|Neeru|Water|தண்ணீர்|पानी|വെള്ളം
ಒಂದು|Ondu|One|ஒன்று|एक|ഒന്ന്
ಎರಡು|Eradu|Two|இரண்டு|दो|രണ്ട്
ಮೂರು|Mooru|Three|மூன்று|तीन|മൂന്ന്
ಕೊಡಿ|Kodi|Please give|கொடுங்கள்|दीजिए|തരൂ
ಬೇಕು|Beku|Want|வேண்டும்|चाहिए|വേണം
ಬೇಡ|Beda|Don't want|வேண்டாம்|नहीं चाहिए|വേണ്ട
ಹೌದು|Haudu|Yes|ஆம்|हाँ|അതെ
ಇಲ್ಲ|Illa|No|இல்லை|नहीं|ഇല്ല
ಹಾಲು|Haalu|Milk|பால்|दूध|പാൽ
ಸಕ್ಕರೆ|Sakkare|Sugar|சர்க்கரை|चीनी|പഞ്ചസാര
ದೋಸೆ|Dose|Dosa|தோசை|डोसा|ദോശ
ಊಟ|Oota|Meal|உணவு|भोजन|ഭക്ഷണം
ಮನೆ|Mane|House|வீடு|घर|വീട്
ಕೆಲಸ|Kelasa|Work|வேலை|काम|ജോലി
ಬನ್ನಿ|Banni|Please come|வாருங்கள்|आइए|വരൂ
ಹೋಗಿ|Hogi|Please go|செல்லுங்கள்|जाइए|പോകൂ
ನಾನು|Naanu|I|நான்|मैं|ഞാൻ
ನೀವು|Neevu|You (polite)|நீங்கள்|आप|നിങ്ങൾ
ನನಗೆ|Nanage|To me|எனக்கு|मुझे|എനിക്ക്
ಇಲ್ಲಿ|Illi|Here|இங்கே|यहाँ|ഇവിടെ
ಅಲ್ಲಿ|Alli|There|அங்கே|वहाँ|അവിടെ
ಎಲ್ಲಿ|Elli|Where|எங்கே|कहाँ|എവിടെ
ಎಷ್ಟು|Eshtu|How much|எவ்வளவு|कितना|എത്ര
ಏನು|Enu|What|என்ன|क्या|എന്ത്
ಇಂದು|Indu|Today|இன்று|आज|ഇന്ന്
ನಾಳೆ|Naale|Tomorrow|நாளை|कल (आने वाला)|നാളെ
ನಿನ್ನೆ|Ninne|Yesterday|நேற்று|कल (बीता हुआ)|ഇന്നലെ
ಹೂವು|Hoovu|Flower|பூ|फूल|പൂവ്
ಹಣ್ಣು|Hannu|Fruit|பழம்|फल|പഴം
ತರಕಾರಿ|Tarakari|Vegetable|காய்கறி|सब्ज़ी|പച്ചക്കറി
ಟೊಮೇಟೊ|Tometo|Tomato|தக்காளி|टमाटर|തക്കാളി
ಈರುಳ್ಳಿ|Eerulli|Onion|வெங்காயம்|प्याज़|ഉള്ളി
ಅರ್ಧ|Ardha|Half|பாதி|आधा|പകുതി
ಚೀಲ|Cheela|Bag|பை|थैला|സഞ്ചി
ರಸ್ತೆ|Raste|Road|சாலை|सड़क|റോഡ്
ಎಡ|Eda|Left|இடது|बायाँ|ഇടത്
ಬಲ|Bala|Right|வலது|दायाँ|വലത്
ನಿಲ್ಲಿಸಿ|Nillisi|Please stop|நிறுத்துங்கள்|रोकिए|നിർത്തൂ
ಬಸ್|Bas|Bus|பேருந்து|बस|ബസ്
ಟಿಕೆಟ್|Tiket|Ticket|பயணச்சீட்டு|टिकट|ടിക്കറ്റ്
ಸಹಾಯ|Sahaaya|Help|உதவி|मदद|സഹായം
ಸಮಯ|Samaya|Time|நேரம்|समय|സമയം
ಮಳೆ|Male|Rain|மழை|बारिश|മഴ
ಸ್ನೇಹಿತ|Snehita|Friend (male)|நண்பன்|दोस्त|സുഹൃത്ത്
ಅಮ್ಮ|Amma|Mother|அம்மா|माँ|അമ്മ
ಅಪ್ಪ|Appa|Father|அப்பா|पिता|അച്ഛൻ
ಧನ್ಯವಾದ|Dhanyavaada|Thank you|நன்றி|धन्यवाद|നന്ദി
ಗೊತ್ತಿಲ್ಲ|Gottilla|Don't know|தெரியாது|पता नहीं|അറിയില്ല
ಕ್ಷಮಿಸಿ|Kshamisi|Sorry|மன்னிக்கவும்|माफ़ कीजिए|ക്ഷമിക്കൂ
ನಿಧಾನವಾಗಿ|Nidhaanavaagi|Slowly|மெதுவாக|धीरे से|പതുക്കെ
ಅಕ್ಕ|Akka|Older sister|அக்கா|बड़ी बहन|ചേച്ചി`);
export const lines =
  rows(`ಒಂದು ಕಾಫಿ ಕೊಡಿ|Ondu kaafi kodi|One coffee, please.|ஒரு காபி கொடுங்க.|एक कॉफ़ी दीजिए।|ഒരു കാപ്പി തരൂ.
ನನಗೆ ನೀರು ಬೇಕು|Nanage neeru beku|I want water.|எனக்கு தண்ணீர் வேண்டும்.|मुझे पानी चाहिए।|എനിക്ക് വെള്ളം വേണം.
ಎರಡು ದೋಸೆ ಕೊಡಿ|Eradu dose kodi|Two dosas, please.|இரண்டு தோசை கொடுங்கள்.|दो डोसे दीजिए।|രണ്ട് ദോശ തരൂ.
ಸ್ವಲ್ಪ ಹಾಲು ಕೊಡಿ|Swalpa haalu kodi|Some milk, please.|கொஞ்சம் பால் கொடுங்கள்.|थोड़ा दूध दीजिए।|കുറച്ച് പാൽ തരൂ.
ನನಗೆ ಸಹಾಯ ಬೇಕು|Nanage sahaaya beku|I need help.|எனக்கு உதவி வேண்டும்.|मुझे मदद चाहिए।|എനിക്ക് സഹായം വേണം.
ಇಲ್ಲಿ ನಿಲ್ಲಿಸಿ|Illi nillisi|Please stop here.|இங்கே நிறுத்துங்கள்.|यहाँ रोकिए।|ഇവിടെ നിർത്തൂ.
ನಾಳೆ ಬನ್ನಿ|Naale banni|Please come tomorrow.|நாளை வாருங்கள்.|कल आइए।|നാളെ വരൂ.
ಎಲ್ಲಿಗೆ ಹೋಗಬೇಕು?|Ellige hogabeku?|Where do you want to go?|எங்கே போக வேண்டும்?|कहाँ जाना है?|എവിടെ പോകണം?
ಮೆಟ್ರೋ ಸ್ಟೇಷನ್‌ಗೆ ಹೋಗಿ|Metro stationge hogi|Please go to the metro station.|மெட்ரோ நிலையத்திற்குச் செல்லுங்கள்.|मेट्रो स्टेशन चलिए।|മെട്രോ സ്റ്റേഷനിലേക്ക് പോകൂ.
ನೂರು ರೂಪಾಯಿ ಆಗುತ್ತೆ|Nooru roopaayi aagutte|It’ll cost a hundred rupees.|நூறு ரூபாய் ஆகும்.|सौ रुपये लगेंगे।|നൂറ് രൂപ ആവും.
ಮೀಟರ್ ಹಾಕಿ, ದಯವಿಟ್ಟು|Meter haaki, dayavittu|Please use the meter.|தயவுசெய்து மீட்டர் போடுங்கள்.|कृपया मीटर चलाइए।|ദയവായി മീറ്റർ ഇടൂ.
ಸರಿ, ಬನ್ನಿ|Sari, banni|Okay, come along.|சரி, வாருங்கள்.|ठीक है, आइए।|ശരി, വരൂ.
ಕೆಲಸ ಹೇಗಿದೆ?|Kelasa hegide?|How’s work?|வேலை எப்படி இருக்கு?|काम कैसा है?|ജോലി എങ്ങനെയുണ്ട്?
ಏನು ಸಮಸ್ಯೆ?|Enu samasye?|What’s the problem?|என்ன பிரச்சினை?|क्या समस्या है?|എന്താണ് പ്രശ്നം?
ಕೋಡ್ ಒಮ್ಮೆ ನೋಡ್ತೀರಾ?|Code omme nodteera?|Could you check the code once?|கோடை ஒருமுறை பார்ப்பீர்களா?|एक बार कोड देखेंगे?|കോഡ് ഒന്ന് നോക്കാമോ?
ಈಗ ನೋಡ್ತೀನಿ|Eega nodteeni|I’ll look now.|இப்போது பார்க்கிறேன்.|अभी देखता हूँ।|ഇപ്പോൾ നോക്കാം.
ಏನು ಬೇಕು?|Enu beku?|What would you like?|என்ன வேண்டும்?|क्या चाहिए?|എന്ത് വേണം?
ಟೊಮೇಟೊ ಕಿಲೋ ಎಷ್ಟು?|Tometo kilo eshtu?|How much for a kilo of tomatoes?|தக்காளி கிலோ எவ்வளவு?|टमाटर कितने रुपये किलो?|തക്കാളി കിലോയ്ക്ക് എത്ര?
ಕಿಲೋ ನಲವತ್ತು ರೂಪಾಯಿ|Kilo nalavattu roopaayi|Forty rupees a kilo.|கிலோ நாற்பது ரூபாய்.|चालीस रुपये किलो।|കിലോയ്ക്ക് നാൽപ്പത് രൂപ.
ಅರ್ಧ ಕಿಲೋ ಕೊಡಿ|Ardha kilo kodi|Half a kilo, please.|அரை கிலோ கொடுங்கள்.|आधा किलो दीजिए।|അര കിലോ തരൂ.
ಇಗೋ, ತಗೊಳ್ಳಿ|Igo, tagolli|Here you go.|இதோ, வாங்கிக்கோங்க.|ये लीजिए।|ഇതാ, വാങ്ങൂ.
ಸಕ್ಕರೆ ಬೇಕಾ?|Sakkare bekaa?|Would you like sugar?|சர்க்கரை வேண்டுமா?|चीनी चाहिए?|പഞ്ചസാര വേണോ?
ಸ್ವಲ್ಪ ಸಾಕು|Swalpa saaku|A little is enough.|கொஞ்சம் போதும்.|थोड़ी काफ़ी है।|കുറച്ച് മതി.
ಕಾಫಿ ಹೇಗಿದೆ?|Kaafi hegide?|How’s the coffee?|காபி எப்படி இருக்கு?|कॉफ़ी कैसी है?|കാപ്പി എങ്ങനെയുണ്ട്?
ತುಂಬಾ ಚೆನ್ನಾಗಿದೆ|Tumbaa chennaagide|It’s really good.|மிகவும் நன்றாக இருக்கு.|बहुत अच्छी है।|വളരെ നന്നായിട്ടുണ്ട്.
ಎಲ್ಲಿಗೆ ಟಿಕೆಟ್?|Ellige tiket?|Ticket to where?|எங்கே டிக்கெட்?|कहाँ का टिकट?|എങ്ങോട്ടാണ് ടിക്കറ്റ്?
ಮೆಜೆಸ್ಟಿಕ್‌ಗೆ ಒಂದು ಟಿಕೆಟ್ ಕೊಡಿ|Majesticge ondu tiket kodi|One ticket to Majestic, please.|மெஜஸ்டிக்கிற்கு ஒரு டிக்கெட் கொடுங்கள்.|मैजेस्टिक का एक टिकट दीजिए।|മജസ്റ്റിക്കിലേക്ക് ഒരു ടിക്കറ്റ് തരൂ.
ಇಪ್ಪತ್ತು ರೂಪಾಯಿ ಕೊಡಿ|Ippattu roopaayi kodi|Twenty rupees, please.|இருபது ரூபாய் கொடுங்கள்.|बीस रुपये दीजिए।|ഇരുപത് രൂപ തരൂ.
ಯುಪಿಐ ಮಾಡಬಹುದಾ?|UPI maadabahudaa?|Can I pay by UPI?|யுபிஐ மூலம் செலுத்தலாமா?|यूपीआई कर सकते हैं?|യുപിഐ വഴി കൊടുക്കാമോ?
ಹೌದು, ಮಾಡಬಹುದು|Haudu, maadabahudu|Yes, you can.|ஆம், செய்யலாம்.|हाँ, कर सकते हैं।|അതെ, ചെയ്യാം.
ಸಕ್ಕರೆ ಬೇಡ|Sakkare beda|No sugar, please.|சர்க்கரை வேண்டாம்.|चीनी नहीं चाहिए।|പഞ്ചസാര വേണ്ട.
ನಮಸ್ಕಾರ, ಬನ್ನಿ|Namaskaara, banni|Hello, welcome!|வணக்கம், வாருங்கள்!|नमस्ते, आइए!|നമസ്കാരം, വരൂ!
ಇಗೋ ನಿಮ್ಮ ಕಾಫಿ|Igo nimma kaafi|Here’s your coffee.|இதோ உங்கள் காபி.|ये रही आपकी कॉफ़ी।|ഇതാ നിങ്ങളുടെ കാപ്പി.
ಧನ್ಯವಾದಗಳು|Dhanyavaadagalu|Thank you!|நன்றி!|धन्यवाद!|നന്ദി!`);
/** Short sentences for the warm-up lessons, beyond the ones above. */
export const lessonLines =
  rows(`ಎಡಕ್ಕೆ ಹೋಗಿ|Edakke hogi|Please go left.|இடது பக்கம் போங்கள்.|बाएँ जाइए।|ഇടത്തോട്ട് പോകൂ.
ಬಲಕ್ಕೆ ಹೋಗಿ|Balakke hogi|Please go right.|வலது பக்கம் போங்கள்.|दाएँ जाइए।|വലത്തോട്ട് പോകൂ.
ಎಷ್ಟು ಆಗುತ್ತೆ?|Eshtu aagutte?|How much will it be?|எவ்வளவு ஆகும்?|कितना लगेगा?|എത്രയാകും?
ಈರುಳ್ಳಿ ಕೊಡಿ|Eerulli kodi|Please give me onions.|வெங்காயம் கொடுங்கள்.|प्याज़ दीजिए।|ഉള്ളി തരൂ.
ಚೀಲ ಬೇಡ|Cheela beda|I don’t want a bag.|பை வேண்டாம்.|थैला नहीं चाहिए।|സഞ്ചി വേണ്ട.
ತರಕಾರಿ ಬೇಕು|Tarakari beku|I want vegetables.|காய்கறி வேண்டும்.|सब्ज़ी चाहिए।|പച്ചക്കറി വേണം.
ಬಸ್ ಎಲ್ಲಿ?|Bas elli?|Where is the bus?|பேருந்து எங்கே?|बस कहाँ है?|ബസ് എവിടെ?
ಒಂದು ಟಿಕೆಟ್ ಕೊಡಿ|Ondu tiket kodi|One ticket, please.|ஒரு டிக்கெட் கொடுங்கள்.|एक टिकट दीजिए।|ഒരു ടിക്കറ്റ് തരൂ.
ಟಿಕೆಟ್ ಎಷ್ಟು?|Tiket eshtu?|How much is the ticket?|டிக்கெட் எவ்வளவு?|टिकट कितने का है?|ടിക്കറ്റിന് എത്ര?
ಪುಸ್ತಕ ಕೊಡಿ|Pustaka kodi|Please give me the book.|புத்தகம் கொடுங்கள்.|किताब दीजिए।|പുസ്തകം തരൂ.
ನನಗೆ ಪೆನ್ಸಿಲ್ ಬೇಕು|Nanage pensil beku|I want a pencil.|எனக்கு பென்சில் வேண்டும்.|मुझे पेंसिल चाहिए।|എനിക്ക് പെൻസിൽ വേണം.
ಚೀಲ ಎಲ್ಲಿ?|Cheela elli?|Where is the bag?|பை எங்கே?|थैला कहाँ है?|സഞ്ചി എവിടെ?
ಕ್ಷಮಿಸಿ, ಗೊತ್ತಿಲ್ಲ|Kshamisi, gottilla|Sorry, I don’t know.|மன்னிக்கவும், தெரியாது.|माफ़ कीजिए, पता नहीं।|ക്ഷമിക്കൂ, അറിയില്ല.
ಇಲ್ಲಿ ನೋವಿದೆ|Illi novide|It hurts here.|இங்கே வலிக்கிறது.|यहाँ दर्द है।|ഇവിടെ വേദനയുണ്ട്.
ನಿನ್ನೆಯಿಂದ ಜ್ವರ ಇದೆ|Ninneyinda jwara ide|I’ve had a fever since yesterday.|நேற்றிலிருந்து காய்ச்சல் இருக்கிறது.|कल से बुख़ार है।|ഇന്നലെ മുതൽ പനിയുണ്ട്.
ನಿಧಾನವಾಗಿ ಹೇಳಿ|Nidhaanavaagi heli|Please say it slowly.|மெதுவாகச் சொல்லுங்கள்.|धीरे से कहिए।|പതുക്കെ പറയൂ.`);
