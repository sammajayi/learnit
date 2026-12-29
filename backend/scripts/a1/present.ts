import { G, S, T, U, type UnitData } from "./helpers";

/* The present tense, taught right after "Everyday life" introduces verbs. Added after units 1 to 12 were live, so it is unit 7 on the path
 * but its ids say u13. Forms are the standard written ones. Spanish follows the rest of the course: no vosotros. */

export const FR_PRESENT: UnitData =
  U("The present tense", "See how a verb changes with the person: I speak, you speak, we speak.",
    G(T("Regular verbs", "je parle=I speak | tu parles=you speak (informal) | il parle=he speaks | elle parle=she speaks | nous parlons=we speak | vous parlez=you speak (polite or plural) | ils parlent=they speak (men or mixed) | elles parlent=they speak (women)",
      S("Nous parlons français", "We speak French", "parlez parlent"), S("Ils parlent anglais à l'école", "They speak English at school", "parle parlons"), S("Vous parlez avec ma mère", "You speak with my mother", "parles mon")),
      "Verbs ending in -er", "Drop -er and add an ending for each person: je parle, tu parles, nous parlons, vous parlez, ils parlent. Most French verbs work this way. Parle, parles and parlent all sound the same."),
    G(T("To be", "je suis=I am | tu es=you are (informal) | il est=he is | elle est=she is | nous sommes=we are | vous êtes=you are (polite or plural) | ils sont=they are (men or mixed) | elles sont=they are (women)",
      S("Nous sommes à la maison", "We are at home", "êtes avons"), S("Elles sont à l'école", "They are at school", "est sommes"), S("Vous êtes étudiant", "You are a student", "es sont")),
      "Être", "Être is irregular, so learn each form: je suis, tu es, il est, nous sommes, vous êtes, ils sont. Use it to say who you are, how you are and where you are."),
    G(T("To have", "j'ai=I have | tu as=you have (informal) | il a=he has | elle a=she has | nous avons=we have | vous avez=you have (polite or plural) | ils ont=they have (men or mixed) | elles ont=they have (women)",
      S("Nous avons une voiture", "We have a car", "un ont"), S("Ils ont deux enfants", "They have 2 children", "avez enfant"), S("Elle a vingt ans", "She is 20 years old", "est as")),
      "Avoir", "Avoir is irregular: j'ai, tu as, il a, nous avons, vous avez, ils ont. French also uses it for age and hunger. J'ai vingt ans means I am 20, and j'ai faim means I am hungry."),
    G(T("To go", "je vais=I go | tu vas=you go (informal) | il va=he goes | elle va=she goes | nous allons=we go | vous allez=you go (polite or plural) | ils vont=they go (men or mixed) | elles vont=they go (women)",
      S("Je vais au marché le samedi", "I go to the market on Saturdays", "à va"), S("Nous allons à l'école en bus", "We go to school by bus", "allez au"), S("Où vas-tu maintenant", "Where are you going now?", "va est")),
      "Aller", "Aller ends in -er but is irregular: je vais, tu vas, il va, nous allons, vous allez, ils vont. À and le join to make au: je vais au marché. With la, say à la: je vais à la banque."),
    G(T("To want and can", "je veux=I want | tu veux=you want (informal) | nous voulons=we want | vous voulez=you want (polite or plural) | je peux=I can | tu peux=you can (informal) | nous pouvons=we can | vous pouvez=you can (polite or plural)",
      S("Nous voulons manger au restaurant", "We want to eat at the restaurant", "veux mangeons"), S("Vous pouvez venir demain", "You can come tomorrow", "venez peux"), S("Je peux aller à la banque", "I can go to the bank", "vais au")),
      "Vouloir and pouvoir", "The next verb stays in its basic form: je veux manger, nous pouvons dormir. For he, say il veut and il peut. For they, say ils veulent and ils peuvent."));

export const ES_PRESENT: UnitData =
  U("The present tense", "See how a verb changes with the person: I speak, you speak, we speak.",
    G(T("Verbs ending in -ar", "hablo=I speak | hablas=you speak (informal) | habla=he or she speaks | hablamos=we speak | hablan=they speak | trabajo=I work | trabajas=you work (informal) | trabajan=they work",
      S("Hablamos español en casa", "We speak Spanish at home", "hablan hablo"), S("Ellos trabajan en un hospital", "They work in a hospital", "trabaja una"), S("Tú trabajas mucho", "You work a lot", "trabajo muy")),
      "The ending shows who", "Drop -ar and add an ending: hablo, hablas, habla, hablamos, hablan. Spanish usually leaves out yo, tú and nosotros, because the ending shows who it is. Add usted or ellos if it is not clear."),
    G(T("Verbs ending in -er and -ir", "como=I eat | comes=you eat (informal) | come=he or she eats | comemos=we eat | vivo=I live | vives=you live (informal) | vivimos=we live | viven=they live",
      S("Vivimos en la ciudad", "We live in the city", "viven el"), S("Ella come pan y queso", "She eats bread and cheese", "como comen"), S("Dónde vives ahora", "Where do you live now?", "vivo cuándo")),
      "Almost the same endings", "Both types share most endings: como, comes, come and vivo, vives, vive. Only we is different: comemos, but vivimos. They eat is comen and they live is viven."),
    G(T("To be", "soy=I am (who) | eres=you are (who) | es=he or she is (who) | somos=we are (who) | estoy=I am (how or where) | estás=you are (how or where) | está=he or she is (how or where) | estamos=we are (how or where)",
      S("Nosotros somos estudiantes", "We are students", "estamos soy"), S("Estoy en el parque", "I am in the park", "soy es"), S("Dónde está mi bolsa", "Where is my bag?", "es estoy")),
      "Ser and estar", "Use ser for who or what someone is: soy estudiante. Use estar for how or where someone is: estoy bien, estoy en casa. They are is son or están."),
    G(T("To have and to go", "tengo=I have | tienes=you have (informal) | tiene=he or she has | tenemos=we have | voy=I go | vas=you go (informal) | va=he or she goes | vamos=we go",
      S("Tenemos dos hijos", "We have 2 children", "tengo hijo"), S("Voy al mercado los sábados", "I go to the market on Saturdays", "vas la"), S("Ella tiene veinte años", "She is 20 years old", "es tengo")),
      "Tener and ir", "Both are irregular: tengo, tienes, tiene and voy, vas, va. Spanish uses tener for age: tengo veinte años means I am 20. A and el join to make al: voy al mercado."),
    G(T("To want and can", "quiero=I want | quieres=you want (informal) | quiere=he or she wants | queremos=we want | puedo=I can | puedes=you can (informal) | puede=he or she can | podemos=we can",
      S("Queremos comer ahora", "We want to eat now", "comemos quiero"), S("Puedo ir al banco", "I can go to the bank", "puedes voy"), S("Quieres beber agua", "You want to drink water", "bebes quiero")),
      "Querer and poder", "The vowel changes in most forms: querer becomes quiero, poder becomes puedo. It stays the same for we: queremos, podemos. The next verb keeps its basic form: quiero comer."));
