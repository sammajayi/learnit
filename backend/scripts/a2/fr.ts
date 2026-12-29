import { S, T, U, G, type UnitData } from "../a1/helpers";

/*
 * Points for the native-speaker review:
 * 1. Imparfait chunks (il faisait beau, il pleuvait, c'était super, c'était comment) are taught as set phrases only. Check they are fine at this level.
 * 2. "il y aura du vent" and "il y aura du soleil" are futur simple chunks inside a futur proche theme. Maybe swap for "il va y avoir du vent".
 * 3. Past participle agreement: words are shown in the masculine (je suis allé). The tip says women add an e. No -e/-s variants are tested.
 * 4. "tu as fait" is glossed "did"; j'ai fait can also be "made". Check the gloss "I did" reads well.
 * 5. "où es-tu allé" uses the inverted form with a hyphen. "où tu es allé" or "tu es allé où" would be more casual. Kept the textbook form.
 * 6. Questions are written without "?" in sentences, as the generator strips punctuation. "Qu'est-ce que tu as fait hier" should read fine in the word bank.
 * 7. "on se retrouve" glossed "let's meet", "on se voit" avoided. Check the register.
 * 8. "volontiers" glossed "gladly". It can sound slightly formal to some speakers.
 * 9. "à huit heures et demie" is correct, but "demi" stays masculine only with midi/minuit. Not an issue here, but worth a glance.
 * 10. "hier matin" and "hier après-midi" are both fine. "avant-hier" is hyphenated as in the standard spelling.
 * 11. "un film" in "on a regardé un film": "on" is used for "we" with the past participle unchanged. Confirm this suits the learner.
 */

export const FR_A2: UnitData[] = [
  U("Yesterday", "Talk about what you did and when you did it.",
    G(T("When it happened", "hier=yesterday | hier soir=last night | hier après-midi=yesterday afternoon | avant-hier=the day before yesterday | ce matin=this morning | la semaine dernière=last week | le week-end dernier=last weekend | il y a deux jours=2 days ago",
      S("Hier soir j'ai mangé du poisson", "Last night I ate fish", "demain mange"), S("La semaine dernière j'ai vu ma sœur", "Last week I saw my sister", "prochaine frère"), S("Ce matin j'ai bu du café", "This morning I had coffee", "hier bois")),
      "Time words", "A time word can go first or last. Hier soir j'ai mangé and J'ai mangé hier soir both mean I ate last night. Il y a deux jours means 2 days ago."),
    G(T("I did it", "j'ai mangé=I ate | j'ai bu=I drank | j'ai vu=I saw | j'ai fait=I did | j'ai eu=I had | j'ai acheté=I bought | j'ai pris=I took | j'ai parlé=I spoke",
      S("J'ai acheté du pain hier", "I bought bread yesterday", "achète demain"), S("Hier j'ai pris le bus", "Yesterday I took the bus", "prends train"), S("Tu as vu mon frère", "You saw my brother", "ai ma")),
      "Past with avoir", "For most verbs, the past is j'ai plus the past form of the verb. J'ai mangé means I ate. Tu as vu means you saw."),
    G(T("I went", "je suis allé=I went | je suis arrivé=I arrived | je suis resté=I stayed | je suis parti=I left | je suis venu=I came | je suis rentré=I went home | je suis sorti=I went out | je suis tombé=I fell",
      S("Je suis allé au marché hier", "I went to the market yesterday", "ai à"), S("Je suis rentré à la maison", "I went home", "resté parti"), S("Elle est partie hier soir", "She left last night", "a suis")),
      "Past with être", "Verbs like aller, arriver and partir use je suis, not j'ai. Je suis allé au parc. A woman adds an e when writing: je suis allée."),
    G(T("Weekend stories", "il faisait beau=the weather was nice | il pleuvait=it was raining | c'était super=it was great | j'ai rencontré=I met | j'ai visité=I visited | j'ai dansé=I danced | j'ai dormi=I slept | on a regardé un film=we watched a film",
      S("Samedi il faisait beau", "On Saturday the weather was nice", "pleuvait fait"), S("Dimanche j'ai visité un parc", "On Sunday I visited a park", "visite école"), S("C'était super hier soir", "It was great last night", "faisait beau")),
      "How it was", "Use c'était and il faisait to say how things were. Learn them as set phrases for now. Try C'était super or Il faisait beau."),
    G(T("Asking about your day", "qu'est-ce que tu as fait=what did you do (informal) | qu'est-ce que vous avez fait=what did you do (polite) | où es-tu allé=where did you go (informal) | avec qui=who with | tu as bien dormi=did you sleep well (informal) | c'était comment=how was it | quand=when | tu as aimé=did you like it (informal)",
      S("Qu'est-ce que tu as fait hier", "What did you do yesterday?", "fais vous"), S("Où es-tu allé ce matin", "Where did you go this morning?", "suis à"), S("Tu as aimé le film", "Did you like the film?", "aime un")),
      "Asking about the past", "Use tu with friends and vous with people you don't know. Qu'est-ce que tu as fait ? Qu'est-ce que vous avez fait ?")),

  U("Plans", "Say what you are going to do and make plans with friends.",
    G(T("Going to", "je vais=I am going to | tu vas=you are going to (informal) | il va=he is going to | nous allons=we are going to | vous allez=you are going to (polite or plural) | ils vont=they are going to | je vais manger=I am going to eat | je vais partir=I am going to leave",
      S("Je vais manger au restaurant", "I am going to eat at the restaurant", "ai vas"), S("Nous allons prendre le train", "We are going to take the train", "vont partir"), S("Tu vas acheter du pain", "You are going to buy bread", "ai vais")),
      "Plans with aller", "Use a form of aller plus a verb to say what you are going to do. Je vais manger. Nous allons partir."),
    G(T("When", "demain=tomorrow | après-demain=the day after tomorrow | ce soir=tonight | ce week-end=this weekend | la semaine prochaine=next week | le mois prochain=next month | bientôt=soon | dans deux jours=in 2 days",
      S("Je pars la semaine prochaine", "I am leaving next week", "dernière hier"), S("Demain je vais voir ma mère", "Tomorrow I am going to see my mother", "hier vu"), S("Le train arrive dans deux jours", "The train arrives in 2 days", "hier bientôt")),
      "In and ago", "Dans plus a time means in: dans deux jours is in 2 days. Il y a plus a time means ago: il y a deux jours is 2 days ago."),
    G(T("Invitations and replies", "tu veux venir=do you want to come (informal) | tu peux venir=can you come (informal) | vous voulez=do you want (polite) | volontiers=gladly | bonne idée=good idea | désolé=sorry | je ne peux pas=I can't | une autre fois=another time",
      S("Tu veux venir au parc", "Do you want to come to the park?", "peux viens"), S("Bonne idée je suis libre ce soir", "Good idea, I am free tonight", "occupé demain"), S("Désolé je ne peux pas ce soir", "Sorry, I can't tonight", "veux demain")),
      "Want and can", "After tu veux or tu peux, add a verb, as in tu veux venir ? To say no kindly, say désolé and suggest une autre fois."),
    G(T("Appointments", "le rendez-vous=the appointment | à quelle heure=at what time | vers midi=around noon | à midi=at noon | à deux heures=at 2 o'clock | à huit heures et demie=at half past 8 | je suis en retard=I am late | on se retrouve=let's meet",
      S("J'ai un rendez-vous à deux heures", "I have an appointment at 2 o'clock", "vers midi"), S("À quelle heure on se retrouve", "What time shall we meet?", "midi demain"), S("Je suis en retard désolé", "I am late, sorry", "ai tôt")),
      "Telling the time", "À quelle heure asks what time. Use à for an exact time (à midi, à deux heures) and vers for around (vers midi)."),
    G(T("Weather forecast", "la météo=the weather forecast | il va pleuvoir=it is going to rain | il va neiger=it is going to snow | il va faire beau=it is going to be nice | il va faire froid=it is going to be cold | il va faire chaud=it is going to be hot | il y aura du soleil=it will be sunny | il y aura du vent=it will be windy",
      S("Demain il va pleuvoir", "Tomorrow it is going to rain", "neiger hier"), S("Ce week-end il va faire beau", "It is going to be nice this weekend", "froid chaud"), S("Il va neiger la semaine prochaine", "It is going to snow next week", "pleuvoir hier")),
      "Forecasts", "Il va plus a verb says what is coming: il va pleuvoir, il va faire beau. Il y aura du soleil and il y aura du vent are set phrases for now.")),

  U("Shopping and comparing", "Compare things, say what you prefer and shop for clothes.",
    G(T("More and less", "plus=more | moins=less | plus grand=bigger | plus petit=smaller | plus cher=more expensive | moins cher=cheaper | meilleur=better | aussi grand que=as big as",
      S("Le train est plus rapide que le bus", "The train is faster than the bus", "moins très"), S("Ce sac est moins cher que la valise", "This bag is cheaper than the suitcase", "plus cette"), S("Ma sœur est plus grande que moi", "My sister is taller than me", "petite suis")),
      "Comparing", "Use plus or moins before the word, and que for than. Le train est plus rapide que le bus. Good is an exception: say meilleur, not plus bon."),
    G(T("This one or that one", "ce sac=this bag | cette robe=this dress | cet hôtel=this hotel | ces chaussures=these shoes | celui-ci=this one | celui-là=that one | lequel=which one | l'autre=the other one",
      S("Cette robe est très jolie", "This dress is very pretty", "ce joli"), S("Ces chaussures sont plus chères", "These shoes are more expensive", "cette est"), S("Je voudrais celui-là s'il vous plaît", "I would like that one, please", "celui-ci cette")),
      "This and these", "Use ce for le words, cette for la words and ces for more than one. Before a vowel sound, ce becomes cet: cet hôtel. Celui-ci and celui-là stand in for le words."),
    G(T("What you prefer", "je préfère=I prefer | tu préfères=you prefer (informal) | à mon avis=in my opinion | je pense que=I think that | le meilleur=the best | le pire=the worst | le plus cher=the most expensive | le moins cher=the cheapest",
      S("Je préfère le thé au café", "I prefer tea to coffee", "que du"), S("À mon avis c'est le meilleur", "In my opinion it is the best", "pire ma"), S("Je pense que c'est facile", "I think that it is easy", "difficile qui")),
      "The most and the least", "Add le, la or les before plus or moins to say the most or the least. Le plus cher is the most expensive. The best is le meilleur, or la meilleure for la words."),
    G(T("Trying things on", "essayer=to try on | ma taille=my size | trop grand=too big | trop petit=too small | la cabine d'essayage=the fitting room | ça me va bien=it suits me | je le prends=I'll take it | je vais réfléchir=I'll think about it",
      S("Est-ce que je peux essayer ce manteau", "Can I try on this coat?", "cette essaie"), S("Avez-vous ma taille", "Do you have my size?", "mon avoir"), S("Cette veste est trop petite", "This jacket is too small", "ce grande")),
      "Too big, too small", "Trop means too: trop grand, trop petit. Add an e for la words: la robe est trop grande. When something looks good on you, say ça me va bien."),
    G(T("At the shop", "la promotion=the special offer | les soldes=the sales | une réduction=a discount | gratuit=free (no cost) | le ticket de caisse=the receipt | échanger=to exchange | rembourser=to refund | le vendeur=the shop assistant",
      S("Je voudrais échanger cette chemise", "I would like to exchange this shirt", "ce rembourser"), S("Avez-vous le ticket de caisse", "Do you have the receipt?", "la avoir"), S("C'est moins cher pendant les soldes", "It is cheaper during the sales", "plus la")),
      "Asking politely", "Start with je voudrais plus a verb: je voudrais échanger cette chemise. Add s'il vous plaît at the end. To ask the price, say combien coûte cette robe ?")),

  U("Health and the body", "Say what hurts, visit a pharmacy and understand a doctor's advice.",
    G(T("What hurts", "j'ai mal à la tête=I have a headache | j'ai mal au ventre=I have a stomach ache | j'ai mal à la gorge=I have a sore throat | j'ai mal au dos=my back hurts | le ventre=the stomach | la gorge=the throat | la jambe=the leg | l'oreille=the ear",
      S("J'ai mal à la jambe", "My leg hurts", "au bras"), S("J'ai mal au pied depuis hier", "My foot has hurt since yesterday", "la demain"), S("Elle a mal à la tête", "She has a headache", "ai au")),
      "Saying what hurts", "Use j'ai mal à plus the body part: j'ai mal à la tête. With le words, à and le join to make au: j'ai mal au dos. With les, use aux: j'ai mal aux yeux."),
    G(T("Symptoms", "j'ai de la fièvre=I have a fever | je tousse=I am coughing | j'ai un rhume=I have a cold | j'ai la grippe=I have the flu | je me sens mal=I feel unwell | je me sens mieux=I feel better | je suis allergique=I am allergic | enceinte=pregnant",
      S("Je tousse depuis deux jours", "I have been coughing for 2 days", "hier tu"), S("Je me sens mieux aujourd'hui", "I feel better today", "mal hier"), S("J'ai de la fièvre et je tousse", "I have a fever and I am coughing", "le un")),
      "How long", "Use depuis with the present tense for something still going on. Je tousse depuis deux jours means I have been coughing for 2 days. Je me sens mal depuis hier means I have felt unwell since yesterday."),
    G(T("Must and should", "je dois=I must | tu dois=you must (informal) | il doit=he must | nous devons=we must | vous devez=you must (polite or plural) | ils doivent=they must | il faut=it is necessary to | tu devrais=you should (informal)",
      S("Tu dois boire beaucoup d'eau", "You must drink a lot of water", "bois doit"), S("Je dois voir un médecin", "I must see a doctor", "doit une"), S("Tu devrais te reposer", "You should rest", "se reposes")),
      "Devoir plus a verb", "Devoir means must. Its form changes with the person, but the next verb does not: je dois dormir, nous devons dormir. Tu devrais is softer and means you should. Il faut works for everyone."),
    G(T("At the pharmacy", "la pharmacie=the pharmacy | le médicament=the medicine | les comprimés=the tablets | le sirop pour la toux=the cough syrup | une ordonnance=a prescription | deux fois par jour=twice a day | avant de manger=before eating | après le repas=after the meal",
      S("Où est la pharmacie", "Where is the pharmacy?", "qui le"), S("Avez-vous une ordonnance", "Do you have a prescription?", "un avoir"), S("Prenez ce sirop deux fois par jour", "Take this syrup twice a day", "cette prendre")),
      "How often", "Use fois to say how many times. Une fois par jour is once a day. Deux fois par jour is twice a day. Par means per, as in par semaine."),
    G(T("Seeing the doctor", "l'infirmière=the nurse | la santé=health | une piqûre=an injection | depuis quand=since when | ouvrez la bouche=open your mouth | respirez=breathe | restez au lit=stay in bed | c'est grave=it is serious",
      S("Vous devez rester au lit", "You must stay in bed", "restez dois"), S("Depuis quand avez-vous mal", "How long have you been in pain?", "où combien"), S("Ouvrez la bouche s'il vous plaît", "Open your mouth, please", "le ouvrir")),
      "Instructions", "Doctors use the vous form without the word vous: ouvrez, respirez, restez. Most of these end in ez. To a friend, say ouvre, respire, reste.")),
];
