import { G, S, T, U, type UnitData } from "../a1/helpers";

/*
 * Spanish A2, units 9 and 10. Points for the native-speaker review:
 * - Vocabulary is Latin American-neutral. No vosotros forms, no "vale", no "coger".
 * - "adónde fuiste" is written with an accent and as one word (adónde) because the verb is a movement verb.
 *   "a dónde" is also accepted by the RAE, so check house preference.
 * - "lo pasé bien" is common across Latin America and Spain. Some regions prefer "me divertí" or "la pasé bien" (Mexico).
 *   Left as "lo pasé bien", please confirm.
 * - "hacía calor" and "estaba cansado" appear only as set chunks. The gloss "(said by a man)" marks the masculine form.
 * - "hacia el mediodía" (around midday) is slightly formal. In Latin America "al mediodía" or "como a las doce" is more usual.
 * - "pasado mañana" is the same everywhere. "la semana que viene" and "el mes que viene" are fine in both regions,
 *   though "la próxima semana" is also very common in Latin America.
 * - "dentro de dos días" is understood everywhere. "en dos días" is the common Latin American option.
 * - "el paraguas" (umbrella) and "el pronóstico" (forecast) are Latin American-neutral. Spain also says "la previsión".
 * - "va a hacer calor" is the forecast form used in the unit instead of "hará calor", which the learner has not met.
 * - Theme 1 of unit 9 uses past verbs (comí, estuve, trabajé) in sentences before the verb themes teach them.
 *   The tip previews them. Reorder if you would rather keep the time markers verb-free.
 * - "Salí" is glossed "I left" and used in "Salí de casa a las ocho". It can also mean "I went out".
 * - Tip bodies include "¿" and "?" for the Spanish examples. The sentence builder has no punctuation, but tips are prose.
 * - "quizás otro día" and "me encantaría" are natural but check tone for a polite refusal.
 * - Unit 10 weather: "va a haber viento" was left out in favour of "va a hacer sol", to avoid the impersonal haber pattern.
 */
export const ES_A2: UnitData[] = [
  U("Yesterday", "Talk about what happened, from this morning to last weekend.",
    G(T("Time markers", "ayer=yesterday | anoche=last night | esta mañana=this morning | la semana pasada=last week | hace dos días=2 days ago | el año pasado=last year | el fin de semana pasado=last weekend | hace una hora=an hour ago",
      S("Ayer comí arroz", "Yesterday I ate rice", "hoy como"), S("Hace dos días estuve aquí", "I was here 2 days ago", "dentro tres"), S("La semana pasada trabajé mucho", "Last week I worked a lot", "próxima trabajo")),
      "Start with a time word", "A time word usually goes first. Ayer comí arroz means yesterday I ate rice. Hace plus a time means ago: hace dos días is 2 days ago."),
    G(T("Regular -ar verbs", "hablé=I spoke | hablaste=you spoke (informal) | habló=he or she spoke | trabajé=I worked | compré=I bought | llegué=I arrived | caminé=I walked | cociné=I cooked",
      S("Hablé con mi madre", "I spoke to my mother", "hablo hermano"), S("Ayer compré pan y queso", "Yesterday I bought bread and cheese", "compro leche"), S("Hablaste con ella", "You spoke to her", "hablé él")),
      "Past of -ar verbs", "Drop -ar and add -é for I, -aste for you and -ó for he or she: hablé, hablaste, habló. The accent matters: hablo is I speak, habló is he or she spoke. Llegar adds a u: llegué."),
    G(T("Regular -er and -ir verbs", "comí=I ate | comiste=you ate (informal) | comió=he or she ate | bebí=I drank | salí=I left | escribí=I wrote | aprendí=I learnt | viví=I lived",
      S("Comiste pollo anoche", "You ate chicken last night", "como pescado"), S("Ayer bebí mucha agua", "Yesterday I drank a lot of water", "beber jugo"), S("Salí de casa a las ocho", "I left home at 8", "salgo nueve")),
      "Past of -er and -ir verbs", "Drop -er or -ir and add -í for I, -iste for you and -ió for he or she. Comí, comiste, comió. Both verb types use the same endings."),
    G(T("Irregular essentials", "fui=I went | fuiste=you went (informal) | hice=I did | hizo=he or she did | vi=I saw | tuve=I had | estuve=I was there | fue=it was",
      S("Fui al mercado con mi madre", "I went to the market with my mother", "voy tienda"), S("Ayer tuve mucho trabajo", "Yesterday I had a lot of work", "tengo hice"), S("Vi a tu hermano en el parque", "I saw your brother in the park", "veo hermana")),
      "Learn these as they are", "Some very common verbs have their own past forms. Fui al mercado (I went to the market). Hice la cena (I made dinner)."),
    G(T("Weekend stories", "qué hiciste=what did you do (informal) | adónde fuiste=where did you go (informal) | cómo estuvo=how was it | lo pasé bien=I had a good time | fue divertido=it was fun | hacía calor=it was hot | estaba cansado=I was tired (said by a man) | y después=and then",
      S("Qué hiciste el fin de semana pasado", "What did you do last weekend?", "hice fuiste"), S("Fui al parque y lo pasé bien", "I went to the park and I had a good time", "fue voy"), S("Hacía calor y estaba cansado", "It was hot and I was tired", "hace estoy")),
      "Ask about someone's day", "To ask a friend, say ¿Qué hiciste ayer? (what did you do yesterday?). For how things were, learn hacía calor and estaba cansado as set phrases.")),

  U("Plans", "Say what you are going to do, invite friends and set a time.",
    G(T("Going to", "voy a=I am going to | vas a=you are going to (informal) | va a=he or she is going to | vamos a=we are going to | voy a viajar=I am going to travel | vamos a cenar=we are going to have dinner | no voy a trabajar=I am not going to work | qué vas a hacer=what are you going to do (informal)",
      S("Mañana voy a trabajar", "Tomorrow I am going to work", "vas fui"), S("Qué vas a hacer mañana", "What are you going to do tomorrow?", "hiciste voy"), S("Ella va a llegar a las ocho", "She is going to arrive at 8", "llegó vamos")),
      "Plans with ir a", "Use voy a, vas a or vamos a plus a verb for plans. Voy a comer means I am going to eat. Vamos a salir means we are going to go out."),
    G(T("When", "mañana=tomorrow | pasado mañana=the day after tomorrow | la semana que viene=next week | esta noche=tonight | pronto=soon | dentro de dos días=in 2 days | el mes que viene=next month | el sábado que viene=next Saturday",
      S("Pasado mañana voy a viajar", "The day after tomorrow I am going to travel", "ayer fui"), S("La semana que viene estoy libre", "Next week I am free", "pasada ocupado"), S("Dentro de dos días vamos a salir", "In 2 days we are going to go out", "hace ayer")),
      "Looking ahead", "Que viene means next: la semana que viene. Dentro de means in, for time ahead: dentro de dos días is in 2 days. Pasado mañana is the day after tomorrow."),
    G(T("Invitations", "quieres venir=do you want to come (informal) | puedes venir=can you come (informal) | te invito=my treat | vamos=let's go | me encantaría=I would love to | con mucho gusto=gladly | lo siento=I am sorry | quizás otro día=maybe another day",
      S("Quieres venir al parque", "Do you want to come to the park?", "quiero vamos"), S("Me encantaría pero estoy ocupado", "I would love to, but I am busy", "gusto siento"), S("Lo siento no puedo hoy", "I am sorry, I can't today", "quieres encantaría")),
      "Yes and no, politely", "After quieres or puedes, use the plain verb: ¿Quieres venir? To say no, say sorry first and give a reason: Lo siento, no puedo hoy."),
    G(T("Appointments", "la cita=the appointment | la reunión=the meeting | a qué hora=at what time | a las tres=at 3 | a la una=at 1 | hacia el mediodía=around midday | en punto=on the dot | llegar temprano=to arrive early",
      S("La cita es a las tres", "The appointment is at 3", "una reunión"), S("A qué hora es la reunión", "What time is the meeting?", "cita cuándo"), S("Llego hacia el mediodía", "I will arrive around midday", "llegó tres")),
      "Telling the time", "Use a las plus the hour: a las tres. For one o'clock, say a la una. Hacia means around: hacia el mediodía."),
    G(T("Weather forecast", "el pronóstico=the forecast | va a llover=it is going to rain | va a nevar=it is going to snow | va a hacer calor=it is going to be hot | va a hacer frío=it is going to be cold | va a hacer sol=it is going to be sunny | el paraguas=the umbrella | el cielo=the sky",
      S("Mañana va a llover", "Tomorrow it is going to rain", "nevar paraguas"), S("Esta noche va a hacer frío", "Tonight it is going to be cold", "calor sol"), S("Pasado mañana va a hacer sol", "The day after tomorrow it is going to be sunny", "llover cielo")),
      "Weather plans", "For weather, use va a hacer plus calor, frío or sol. Rain and snow have their own verbs: va a llover, va a nevar.")),

  U("Shopping and comparing", "Compare things, say what you prefer and shop for clothes.",
    G(T("More and less", "más=more | menos=less | más grande=bigger | más pequeño=smaller | más caro=more expensive | más barato=cheaper | mejor=better | tan grande como=as big as",
      S("El tren es más rápido que el autobús", "The train is faster than the bus", "menos muy"), S("Esta bolsa es más barata que la maleta", "This bag is cheaper than the suitcase", "cara este"), S("Mi hermana es más alta que yo", "My sister is taller than me", "baja soy")),
      "Comparing", "Use más or menos before the word, and que for than. El tren es más rápido que el autobús. Better and worse have their own words: mejor and peor."),
    G(T("This one or that one", "este vestido=this dress | esta camisa=this shirt | estos zapatos=these shoes | estas llaves=these keys | ese vestido=that dress | esa camisa=that shirt | aquel hotel=that hotel over there | el otro=the other one",
      S("Este vestido es muy bonito", "This dress is very pretty", "esta bonita"), S("Estos zapatos son más caros", "These shoes are more expensive", "estas es"), S("Quisiera ese por favor", "I would like that one, please", "este estos")),
      "This and that", "Este and estos go with el words, esta and estas with la words. Use ese or esa for that. Use aquel or aquella for something further away."),
    G(T("What you prefer", "prefiero=I prefer | prefieres=you prefer (informal) | prefiere=he or she prefers | creo que=I think that | el mejor=the best | el peor=the worst | el más caro=the most expensive | el más barato=the cheapest",
      S("Prefiero el té al café", "I prefer tea to coffee", "que del"), S("Creo que es difícil", "I think that it is difficult", "fácil son"), S("Este es el mejor restaurante de la ciudad", "This is the best restaurant in the city", "peor buena")),
      "The most and the best", "Add el or la before más to say the most: el más caro, la más barata. The best is el mejor or la mejor. Preferir changes e to ie: prefiero, prefieres, prefiere."),
    G(T("Trying things on", "probarse=to try on | mi talla=my size | demasiado grande=too big | demasiado pequeño=too small | el probador=the fitting room | me queda bien=it fits me well | me lo llevo=I'll take it | lo voy a pensar=I'll think about it",
      S("Puedo probarme este abrigo", "Can I try on this coat?", "esta probarse"), S("Tiene mi talla", "Do you have my size?", "tengo tu"), S("Esta chaqueta es demasiado pequeña", "This jacket is too small", "este grande")),
      "How it fits", "Say me queda bien for one item and me quedan bien for more than one. Este vestido me queda bien. Estos zapatos me quedan bien."),
    G(T("At the shop", "la oferta=the special offer | las rebajas=the sales | un descuento=a discount | gratis=free (no cost) | el recibo=the receipt | cambiar=to exchange | devolver=to return an item | el vendedor=the shop assistant",
      S("Quisiera cambiar esta camisa", "I would like to exchange this shirt", "este devolver"), S("Necesito el recibo", "I need the receipt", "la necesitas"), S("Hay un descuento hoy", "There is a discount today", "una son")),
      "Asking politely", "Start with quisiera plus a verb: quisiera cambiar esta camisa. Add por favor at the end. To ask the price, say ¿Cuánto cuesta?")),

  U("Health and the body", "Say what hurts, visit a pharmacy and understand a doctor's advice.",
    G(T("What hurts", "me duele la cabeza=my head hurts | me duele el estómago=my stomach hurts | me duele la espalda=my back hurts | me duelen los pies=my feet hurt | la garganta=the throat | la pierna=the leg | el oído=the ear | el dolor=the pain",
      S("Me duele la garganta", "My throat hurts", "duelen el"), S("Hoy me duelen los ojos", "Today my eyes hurt", "duele las"), S("A mi hermano le duele la pierna", "My brother's leg hurts", "duelen el")),
      "Saying what hurts", "Use me duele for one thing and me duelen for more than one: me duele la cabeza, me duelen los pies. Spanish uses el or la here, not my. To ask a friend, say ¿Te duele?"),
    G(T("Symptoms", "tengo fiebre=I have a fever | tengo tos=I have a cough | tengo un resfriado=I have a cold | tengo gripe=I have the flu | me siento mal=I feel unwell | me siento mejor=I feel better | soy alérgico=I am allergic (said by a man) | embarazada=pregnant",
      S("Tengo tos desde hace dos días", "I have had a cough for 2 days", "hasta tienes"), S("Hoy me siento mejor", "Today I feel better", "mal sientes"), S("Tengo fiebre y me siento mal", "I have a fever and I feel unwell", "siente mejor")),
      "How long", "Use desde hace plus a length of time for something still going on. Tengo tos desde hace dos días means I have had a cough for 2 days. For a starting point, use desde: desde ayer."),
    G(T("Must and should", "tengo que=I have to | tienes que=you have to (informal) | tiene que=he or she has to | tenemos que=we have to | tienen que=they have to | debo=I must | hay que=it is necessary to | deberías=you should (informal)",
      S("Tienes que beber mucha agua", "You have to drink a lot of water", "tengo bebes"), S("Tengo que ver al médico", "I have to see the doctor", "tiene veo"), S("Deberías descansar hoy", "You should rest today", "descansas debo")),
      "Tener que plus a verb", "Tener que means to have to. The form of tener changes with the person, but the next verb does not: tengo que dormir, tenemos que dormir. Deberías is softer and means you should. Hay que works for everyone."),
    G(T("At the pharmacy", "la farmacia=the pharmacy | la medicina=the medicine | las pastillas=the tablets | el jarabe=the cough syrup | una receta=a prescription | dos veces al día=twice a day | antes de comer=before eating | después de la cena=after dinner",
      S("Dónde está la farmacia", "Where is the pharmacy?", "es el"), S("Tiene una receta", "Do you have a prescription?", "un tengo"), S("Tome este jarabe dos veces al día", "Take this cough syrup twice a day", "esta tomar")),
      "How often", "Use vez or veces to say how many times. Una vez al día is once a day. Dos veces al día is twice a day. Al día means per day."),
    G(T("Seeing the doctor", "la enfermera=the nurse | la salud=health | una inyección=an injection | desde cuándo=since when | abra la boca=open your mouth | respire=breathe | quédese en cama=stay in bed | es grave=it is serious",
      S("Usted tiene que quedarse en cama", "You have to stay in bed", "tienes quédese"), S("Desde cuándo le duele", "How long has it hurt?", "dónde duelen"), S("Abra la boca por favor", "Open your mouth, please", "el abrir")),
      "Instructions", "Doctors use the polite form: abra, respire, quédese. To a friend, say abre, respira, quédate. Add por favor to sound kinder.")),
];
