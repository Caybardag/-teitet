import type {
  GrammarQuestion,
  ListeningTrack,
  ReadingPassage,
  SpeakingPrompt,
  UserStudyState,
  VocabularyQuestion,
  WritingPrompt,
} from '../types/itep';
import {
  EXTRA_GRAMMAR_QUESTIONS,
  EXTRA_LISTENING_TRACKS,
  EXTRA_READING_PASSAGES,
  EXTRA_SPEAKING_PROMPTS,
  EXTRA_VOCABULARY_QUESTIONS,
  EXTRA_WRITING_PROMPTS,
} from './itepBankExpansion';

// Custom iTEP-style / Unofficial Practice Question Bank
export const GRAMMAR_QUESTIONS: GrammarQuestion[] = [
  // ESSENTIAL GRAMMAR (Verified Format): 15 Fill-in-the-Blank Questions (A2 -> B2)
  {
    id: 'g-p1-1',
    part: 1,
    cefr: 'B1',
    topic: 'Conditionals',
    prompt:
      'If the regional office _____ the quarterly audit on Friday, the compliance team will submit the report before Monday.',
    options: ['completes', 'completed', 'will complete', 'had completed'],
    correctIndex: 0,
    explanation:
      'In a first conditional sentence expressing a real future possibility, use the present simple ("completes") in the if-clause and "will + base verb" in the main clause.',
    turkishExplanation:
      'Gerçekleşmesi muhtemel gelecek durumları anlatan Type 1 koşullu cümlelerde "if" yan cümlesinde Simple Present (completes), ana cümlede "will + fiil" kullanılır.',
  },
  {
    id: 'g-p1-2',
    part: 1,
    cefr: 'B1',
    topic: 'Prepositions & Time Clauses',
    prompt:
      'All visiting researchers must register at the reception desk _____ entering the laboratory wing.',
    options: ['during', 'before', 'until', 'since'],
    correctIndex: 1,
    explanation:
      '"Before" can be followed directly by a gerund (-ing form) to show sequence. "During" requires a noun phrase, not a gerund.',
    turkishExplanation:
      '"Before" kelimesinden sonra doğrudan "-ing" (gerund) gelebilir. "During" ise yalnızca isim tamlaması alır, fiilimsi almaz.',
  },
  {
    id: 'g-p1-3',
    part: 1,
    cefr: 'B2',
    topic: 'Passive Voice & Modals',
    prompt:
      'Because the main server was undergoing scheduled maintenance, archived files _____ accessed from remote terminals.',
    options: ['could not be', 'cannot have', 'did not', 'were not able'],
    correctIndex: 0,
    explanation:
      'The subject "archived files" receives the action (passive voice). Past modal passive requires "could not be + past participle (accessed)".',
    turkishExplanation:
      'Özne ("archived files") edilgen durumdadır. Geçmiş zaman edilgen yeterlilik yapısı için "could not be + V3 (accessed)" gerekir.',
  },
  {
    id: 'g-p1-4',
    part: 1,
    cefr: 'B2',
    topic: 'Relative Clauses',
    prompt:
      'Dr. Alvarez, _____ research on urban heat islands won an international grant, will speak at tomorrow’s symposium.',
    options: ['who', 'whom', 'whose', 'which'],
    correctIndex: 2,
    explanation:
      '"Whose" is the possessive relative pronoun linking "Dr. Alvarez" to "research" ("her research").',
    turkishExplanation:
      'Aitlik bildiren ilgi zamiri "whose", Dr. Alvarez ile "research" (araştırması) arasında sahiplik bağı kurar.',
  },
  {
    id: 'g-p1-5',
    part: 1,
    cefr: 'A2',
    topic: 'Verb Tenses & Aspect',
    prompt:
      'Marcus _____ at the logistics firm for nearly six years before he transferred to the Berlin branch.',
    options: ['works', 'is working', 'had worked', 'has been working'],
    correctIndex: 2,
    explanation:
      'Past perfect ("had worked") clearly indicates an action completed prior to another past action ("transferred").',
    turkishExplanation:
      'Geçmişteki bir eylemden ("transferred") daha önce gerçekleşmiş bir durumu ifade etmek için Past Perfect ("had worked") kullanılır.',
  },
  {
    id: 'g-p1-6',
    part: 1,
    cefr: 'B2',
    topic: 'Conjunctions & Contrast',
    prompt:
      '_____ the steep rise in raw material costs, the manufacturer maintained its retail prices throughout the year.',
    options: ['Although', 'Despite', 'However', 'Whereas'],
    correctIndex: 1,
    explanation:
      '"Despite" is a preposition followed by a noun phrase ("the steep rise..."). "Although" and "whereas" require a full clause with a verb.',
    turkishExplanation:
      '"Despite" edattır ve ardından isim öbeği alır. "Although" ve "whereas" bağlaç olduğu için özne + yüklem içeren tam cümle ister.',
  },
  {
    id: 'g-p1-7',
    part: 1,
    cefr: 'B1',
    topic: 'Gerunds & Infinitives',
    prompt:
      'The project coordinator suggested _____ the client presentation until all survey figures were verified.',
    options: ['postpone', 'to postpone', 'postponing', 'postponed'],
    correctIndex: 2,
    explanation:
      'The verb "suggest" is followed by a gerund (-ing) or a "that"-clause, never directly by a "to"-infinitive.',
    turkishExplanation:
      '"Suggest" fiili kendisinden sonra doğrudan "-ing" (gerund) alır; "to + fiil" (infinitive) ile kullanılmaz.',
  },
  {
    id: 'g-p1-8',
    part: 1,
    cefr: 'B2',
    topic: 'Subject-Verb Agreement',
    prompt:
      'Neither the quarterly projections nor the revised budget _____ approved by the finance committee yet.',
    options: ['has been', 'have been', 'are being', 'were'],
    correctIndex: 0,
    explanation:
      'With "neither ... nor", the verb agrees with the closer noun ("the revised budget", singular), and "yet" signals present perfect.',
    turkishExplanation:
      '"Neither ... nor" yapısında yüklem en yakın özneye ("the revised budget" - tekil) uyar; "yet" ise Present Perfect ("has been") gerektirir.',
  },
  {
    id: 'g-p1-9',
    part: 1,
    cefr: 'A2',
    topic: 'Modals of Necessity',
    prompt:
      'Applicants who have already submitted their transcripts online _____ bring paper copies to the interview.',
    options: ['do not have to', 'must not to', 'need not to', 'ought not'],
    correctIndex: 0,
    explanation:
      '"Do not have to" expresses lack of necessity ("not required"). "Must not" expresses prohibition, and "need not" cannot take "to".',
    turkishExplanation:
      'Zorunluluk olmadığını (gerek kalmadığını) anlatmak için "do not have to" kullanılır. "Must not" yasak bildirir.',
  },
  {
    id: 'g-p1-10',
    part: 1,
    cefr: 'B1',
    topic: 'Comparatives & Correlatives',
    prompt:
      'The _____ the calibration process is, the more reliable the sensor readings become.',
    options: ['precise', 'more precise', 'most precise', 'precisely'],
    correctIndex: 1,
    explanation:
      'Correlative comparison follows the pattern "the + comparative ..., the + comparative ...": "the more precise ... the more reliable".',
    turkishExplanation:
      '"Ne kadar ... o kadar ..." kalıbında her iki tarafta da comparative yapı ("the more precise ... the more reliable") kullanılır.',
  },
  {
    id: 'g-p1-11',
    part: 1,
    cefr: 'B2',
    topic: 'Conditional Inversion',
    prompt:
      '_____ the delivery arrive ahead of schedule, please notify the warehouse supervisor immediately.',
    options: ['Should', 'Would', 'Had', 'Were'],
    correctIndex: 0,
    explanation:
      'Inverted first conditional replaces "If the delivery should arrive..." with "Should the delivery arrive..." (base verb "arrive").',
    turkishExplanation:
      'Type 1 koşul cümlesinde "If" atılıp devrik yapı kurulduğunda başa "Should" gelir ve fiil yalın halde ("arrive") kullanılır.',
  },
  {
    id: 'g-p1-12',
    part: 1,
    cefr: 'B1',
    topic: 'Reported Speech',
    prompt:
      'The department chair informed the faculty that the curriculum review _____ postponed until October.',
    options: ['has been', 'had been', 'will be', 'is being'],
    correctIndex: 1,
    explanation:
      'When the reporting verb is past ("informed"), present/past perfect shifts back to past perfect ("had been").',
    turkishExplanation:
      'Aktarım fiili geçmiş zamanda ("informed") olduğunda zaman uyumu gereği Past Perfect ("had been") tercih edilir.',
  },
  {
    id: 'g-p1-13',
    part: 1,
    cefr: 'B2',
    topic: 'Participle Clauses',
    prompt:
      '_____ by two independent audits, the energy-efficiency claim earned certification within a month.',
    options: ['Supporting', 'Supported', 'Having support', 'To support'],
    correctIndex: 1,
    explanation:
      'A passive past-participle clause ("Supported by...") reduces "Because it was supported by..." modifying "the energy-efficiency claim".',
    turkishExplanation:
      'Edilgen kısaltma (Participle Clause): İddia "desteklendiği için" anlamında geçmiş zaman ortacı V3 ("Supported") kullanılır.',
  },
  {
    id: 'g-p1-14',
    part: 1,
    cefr: 'A2',
    topic: 'Pronouns & Quantifiers',
    prompt:
      'Only _____ participants stayed after the seminar to ask follow-up questions about the fellowship.',
    options: ['a little', 'a few', 'much', 'every'],
    correctIndex: 1,
    explanation:
      '"Participants" is a plural countable noun, which takes "a few" rather than "a little" or "much".',
    turkishExplanation:
      '"Participants" sayılabilen çoğul bir isim olduğu için "az sayıda" anlamında "a few" ile kullanılır.',
  },
  {
    id: 'g-p1-15',
    part: 1,
    cefr: 'B2',
    topic: 'Subjunctive & Recommendation',
    prompt:
      'The safety committee recommended that every lab technician _____ annual protective-gear training.',
    options: ['completes', 'complete', 'completed', 'to complete'],
    correctIndex: 1,
    explanation:
      'After verbs of recommendation ("recommend that..."), formal English uses the bare subjunctive verb ("complete") regardless of singular subject.',
    turkishExplanation:
      '"Recommend that..." gibi öneri/gereklilik yapılarından sonra özne tekil olsa bile fiil yalın (subjunctive: "complete") kalır.',
  },

  // LEGACY / ACADEMIC PRACTICE (Not in Essential / Essential-Plus Mock): 12 Error Identification Questions
  {
    id: 'g-p2-1',
    part: 2,
    cefr: 'B1',
    topic: 'Subject-Verb Agreement',
    prompt: 'Identify the underlined segment that contains a grammatical error.',
    segments: [
      { key: 'A', text: 'The collection' },
      { key: 'B', text: 'of rare manuscripts' },
      { key: 'C', text: 'were donated' },
      { key: 'D', text: 'by a retired historian.' },
    ],
    options: [
      'A: The collection',
      'B: of rare manuscripts',
      'C: were donated',
      'D: by a retired historian.',
    ],
    correctIndex: 2,
    explanation:
      'The head noun of the subject is singular ("The collection"), so the verb must be singular: "was donated".',
    turkishExplanation:
      'Öznenin ana kelimesi tekildir ("The collection"). Bu yüzden çoğul "were donated" yerine tekil "was donated" kullanılmalıdır.',
  },
  {
    id: 'g-p2-2',
    part: 2,
    cefr: 'B2',
    topic: 'Parallel Structure',
    prompt: 'Identify the underlined segment that contains a grammatical error.',
    segments: [
      { key: 'A', text: 'The orientation workshop' },
      { key: 'B', text: 'helps new interns' },
      { key: 'C', text: 'organizing their schedules' },
      { key: 'D', text: 'and communicate effectively.' },
    ],
    options: [
      'A: The orientation workshop',
      'B: helps new interns',
      'C: organizing their schedules',
      'D: and communicate effectively.',
    ],
    correctIndex: 2,
    explanation:
      'To keep parallel structure with "and communicate", segment C should be the bare infinitive "organize" (or "to organize").',
    turkishExplanation:
      'Cümledeki "and communicate" ile paralel yapı kurmak için C bölümünde "organizing" yerine "organize" kullanılmalıdır.',
  },
  {
    id: 'g-p2-3',
    part: 2,
    cefr: 'B1',
    topic: 'Comparatives & Modifiers',
    prompt: 'Identify the underlined segment that contains a grammatical error.',
    segments: [
      { key: 'A', text: 'This updated software' },
      { key: 'B', text: 'runs much more faster' },
      { key: 'C', text: 'than the version' },
      { key: 'D', text: 'we installed last spring.' },
    ],
    options: [
      'A: This updated software',
      'B: runs much more faster',
      'C: than the version',
      'D: we installed last spring.',
    ],
    correctIndex: 1,
    explanation:
      'Double comparative error: "faster" already carries the comparative suffix "-er", so "more" must be removed ("runs much faster").',
    turkishExplanation:
      'Çift karşılaştırma hatası: "faster" zaten karşılaştırma eki (-er) aldığı için önüne "more" getirilmez ("much faster").',
  },
  {
    id: 'g-p2-4',
    part: 2,
    cefr: 'B2',
    topic: 'Pronoun Reference & Case',
    prompt: 'Identify the underlined segment that contains a grammatical error.',
    segments: [
      { key: 'A', text: 'Between you and I,' },
      { key: 'B', text: 'the proposed timeline' },
      { key: 'C', text: 'appears far too ambitious' },
      { key: 'D', text: 'for a three-person team.' },
    ],
    options: [
      'A: Between you and I,',
      'B: the proposed timeline',
      'C: appears far too ambitious',
      'D: for a three-person team.',
    ],
    correctIndex: 0,
    explanation:
      'After a preposition ("Between"), use the object pronoun "me" rather than subject pronoun "I": "Between you and me".',
    turkishExplanation:
      '"Between" edatından sonra özne zamiri "I" değil, nesne zamiri "me" gelir: "Between you and me".',
  },
  {
    id: 'g-p2-5',
    part: 2,
    cefr: 'B2',
    topic: 'Countable vs Uncountable Nouns',
    prompt: 'Identify the underlined segment that contains a grammatical error.',
    segments: [
      { key: 'A', text: 'The engineering department' },
      { key: 'B', text: 'ordered several new equipments' },
      { key: 'C', text: 'to measure airflow' },
      { key: 'D', text: 'inside the testing tunnel.' },
    ],
    options: [
      'A: The engineering department',
      'B: ordered several new equipments',
      'C: to measure airflow',
      'D: inside the testing tunnel.',
    ],
    correctIndex: 1,
    explanation:
      '"Equipment" is an uncountable noun in English and never takes "-s" or "several". Use "several pieces of new equipment".',
    turkishExplanation:
      '"Equipment" İngilizcede sayılamayan (uncountable) bir isimdir; çoğul "-s" eki almaz ve "several" ile doğrudan kullanılmaz.',
  },
  {
    id: 'g-p2-6',
    part: 2,
    cefr: 'A2',
    topic: 'Articles & Determiners',
    prompt: 'Identify the underlined segment that contains a grammatical error.',
    segments: [
      { key: 'A', text: 'My advisor recommended' },
      { key: 'B', text: 'taking an university seminar' },
      { key: 'C', text: 'on academic writing' },
      { key: 'D', text: 'before starting my thesis.' },
    ],
    options: [
      'A: My advisor recommended',
      'B: taking an university seminar',
      'C: on academic writing',
      'D: before starting my thesis.',
    ],
    correctIndex: 1,
    explanation:
      '"University" begins with a consonant /j/ sound ("yoo-"), so it requires "a university seminar", not "an".',
    turkishExplanation:
      '"University" kelimesi telaffuzda /y/ ünsüz sesiyle başladığı için "an" değil "a university" şeklinde kullanılır.',
  },
  {
    id: 'g-p2-7',
    part: 2,
    cefr: 'B1',
    topic: 'Prepositions & Verbs',
    prompt: 'Identify the underlined segment that contains a grammatical error.',
    segments: [
      { key: 'A', text: 'During the afternoon session,' },
      { key: 'B', text: 'the panelists discussed about' },
      { key: 'C', text: 'the rising cost' },
      { key: 'D', text: 'of regional rail passes.' },
    ],
    options: [
      'A: During the afternoon session,',
      'B: the panelists discussed about',
      'C: the rising cost',
      'D: of regional rail passes.',
    ],
    correctIndex: 1,
    explanation:
      '"Discuss" is a transitive verb and takes a direct object without "about" ("discussed the rising cost").',
    turkishExplanation:
      '"Discuss" geçişli bir fiildir ve doğrudan nesne alır; "discuss about" kullanımı yanlıştır.',
  },
  {
    id: 'g-p2-8',
    part: 2,
    cefr: 'B2',
    topic: 'Word Form (Adjective vs Adverb)',
    prompt: 'Identify the underlined segment that contains a grammatical error.',
    segments: [
      { key: 'A', text: 'Because the instructions were' },
      { key: 'B', text: 'written remarkably clear,' },
      { key: 'C', text: 'every technician assembled' },
      { key: 'D', text: 'the prototype without assistance.' },
    ],
    options: [
      'A: Because the instructions were',
      'B: written remarkably clear,',
      'C: every technician assembled',
      'D: the prototype without assistance.',
    ],
    correctIndex: 1,
    explanation:
      'An adverb ("clearly") is required to modify the past participle verb "written": "written remarkably clearly".',
    turkishExplanation:
      '"Written" fiilini nitelemek için sıfat ("clear") değil zarf ("clearly") kullanılmalıdır.',
  },
  {
    id: 'g-p2-9',
    part: 2,
    cefr: 'B2',
    topic: 'Dangling Modifiers',
    prompt: 'Identify the underlined segment that contains a grammatical error.',
    segments: [
      { key: 'A', text: 'Walking through the museum courtyard,' },
      { key: 'B', text: 'the glass atrium' },
      { key: 'C', text: 'immediately caught' },
      { key: 'D', text: 'the visitors’ attention.' },
    ],
    options: [
      'A: Walking through the museum courtyard,',
      'B: the glass atrium',
      'C: immediately caught',
      'D: the visitors’ attention.',
    ],
    correctIndex: 1,
    explanation:
      'Dangling modifier: "the glass atrium" cannot walk. The main clause subject must be the person walking ("the visitors noticed the glass atrium").',
    turkishExplanation:
      'Asılı niteleyici (dangling modifier) hatası: Yürüyen özne "cam avlu" olamaz; ana cümlenin öznesi yürüyen kişiler ("the visitors") olmalıdır.',
  },
  {
    id: 'g-p2-10',
    part: 2,
    cefr: 'B1',
    topic: 'Used to / Be used to',
    prompt: 'Identify the underlined segment that contains a grammatical error.',
    segments: [
      { key: 'A', text: 'After working in Tokyo' },
      { key: 'B', text: 'for two years,' },
      { key: 'C', text: 'Nadia is now used to commute' },
      { key: 'D', text: 'by high-speed train.' },
    ],
    options: [
      'A: After working in Tokyo',
      'B: for two years,',
      'C: Nadia is now used to commute',
      'D: by high-speed train.',
    ],
    correctIndex: 2,
    explanation:
      '"Be used to" (meaning accustomed to) requires a gerund (-ing): "is now used to commuting".',
    turkishExplanation:
      '"Alışkın olmak" anlamındaki "be used to" yapısında "to" edattır ve ardından fiil "-ing" alır: "is used to commuting".',
  },
  {
    id: 'g-p2-11',
    part: 2,
    cefr: 'B2',
    topic: 'Conjunctions & Clause Redundancy',
    prompt: 'Identify the underlined segment that contains a grammatical error.',
    segments: [
      { key: 'A', text: 'Although the survey results' },
      { key: 'B', text: 'were encouraging,' },
      { key: 'C', text: 'but the committee decided' },
      { key: 'D', text: 'to expand the pilot study.' },
    ],
    options: [
      'A: Although the survey results',
      'B: were encouraging,',
      'C: but the committee decided',
      'D: to expand the pilot study.',
    ],
    correctIndex: 2,
    explanation:
      'Do not use both "Although" and "but" in the same sentence; remove "but" in segment C.',
    turkishExplanation:
      '"Although" ve "but" aynı cümlede birlikte kullanılmaz; C bölümündeki "but" kaldırılmalıdır.',
  },
  {
    id: 'g-p2-12',
    part: 2,
    cefr: 'A2',
    topic: 'Irregular Past Participles',
    prompt: 'Identify the underlined segment that contains a grammatical error.',
    segments: [
      { key: 'A', text: 'The courier has already' },
      { key: 'B', text: 'took the signed contracts' },
      { key: 'C', text: 'to the legal office' },
      { key: 'D', text: 'on the fourth floor.' },
    ],
    options: [
      'A: The courier has already',
      'B: took the signed contracts',
      'C: to the legal office',
      'D: on the fourth floor.',
    ],
    correctIndex: 1,
    explanation:
      'Present perfect ("has") requires the past participle "taken", not the simple past "took".',
    turkishExplanation:
      'Present Perfect ("has") yapısında fiilin ikinci hali ("took") değil, üçüncü hali ("taken") kullanılır.',
  },
  ...EXTRA_GRAMMAR_QUESTIONS,
];

export const ESSENTIAL_GRAMMAR_QUESTIONS: GrammarQuestion[] = GRAMMAR_QUESTIONS.filter(
  (q) => q.part === 1
);

export const LEGACY_GRAMMAR_QUESTIONS: GrammarQuestion[] = GRAMMAR_QUESTIONS.filter(
  (q) => q.part === 2
);

export const VOCABULARY_QUESTIONS: VocabularyQuestion[] = [
  // PART 1: 6 Fill-in-the-Blank Questions
  {
    id: 'v-p1-1',
    part: 1,
    cefr: 'B1',
    topic: 'Academic & Workplace Verbs',
    prompt:
      'Because the delivery truck was delayed by heavy snow, the warehouse manager had to _____ the unloading schedule.',
    options: ['modify', 'neglect', 'hesitate', 'abolish'],
    correctIndex: 0,
    explanation:
      '"Modify" means to adjust or make partial changes to something such as a schedule or plan.',
    turkishExplanation:
      '"Modify" bir planı veya programı duruma göre uyarlamak, değiştirmek anlamına gelir.',
  },
  {
    id: 'v-p1-2',
    part: 1,
    cefr: 'B2',
    topic: 'Precision Adjectives',
    prompt:
      'Although the preliminary findings were encouraging, the researchers remained _____ about drawing firm conclusions too early.',
    options: ['cautious', 'reckless', 'obsolete', 'trivial'],
    correctIndex: 0,
    explanation:
      '"Cautious" describes being careful to avoid mistakes or premature claims despite early positive signs.',
    turkishExplanation:
      '"Cautious" temkinli, dikkatli demektir; erken sonuç çıkarmaktan kaçınan araştırmacıları tanımlar.',
  },
  {
    id: 'v-p1-3',
    part: 1,
    cefr: 'B2',
    topic: 'Cause & Resource Collocations',
    prompt:
      'Due to a _____ of certified technicians in the region, the solar installation took three weeks longer than expected.',
    options: ['surplus', 'shortage', 'donation', 'refund'],
    correctIndex: 1,
    explanation:
      '"Shortage" means an insufficient supply of something, explaining why the project was delayed.',
    turkishExplanation:
      '"Shortage" yetersizlik, kıtlık/eksiklik anlamına gelir ve işin neden geciktiğini açıklar.',
  },
  {
    id: 'v-p1-4',
    part: 1,
    cefr: 'A2',
    topic: 'Everyday Academic Terms',
    prompt:
      'Students who wish to _____ a library study room must submit an online reservation at least two hours ahead.',
    options: ['reserve', 'cancel', 'borrow', 'repair'],
    correctIndex: 0,
    explanation: '"Reserve" means to book or set aside a room or seat in advance.',
    turkishExplanation:
      '"Reserve" bir odayı veya yeri önceden ayırtmak (rezerve etmek) anlamındadır.',
  },
  {
    id: 'v-p1-5',
    part: 1,
    cefr: 'B1',
    topic: 'Workplace Procedures',
    prompt:
      'Before signing the lease agreement, tenants should _____ every utility clause carefully to avoid unexpected fees.',
    options: ['inspect', 'postpone', 'imitate', 'conceal'],
    correctIndex: 0,
    explanation: '"Inspect" means to examine closely and carefully for accuracy or problems.',
    turkishExplanation:
      '"Inspect" bir belgeyi veya durumu dikkatlice incelemek, kontrol etmek demektir.',
  },
  {
    id: 'v-p1-6',
    part: 1,
    cefr: 'B2',
    topic: 'Academic Discourse',
    prompt:
      'The museum’s new digital archive makes fragile historical maps _____ to scholars around the world.',
    options: ['accessible', 'reluctant', 'fragile', 'ambiguous'],
    correctIndex: 0,
    explanation:
      '"Accessible" means easy to reach, obtain, or use—matching the purpose of a digital archive.',
    turkishExplanation:
      '"Accessible" erişilebilir, ulaşılabilir anlamına gelir.',
  },

  // PART 2: 4 Synonym / Contextual Meaning Questions
  {
    id: 'v-p2-1',
    part: 2,
    cefr: 'B2',
    topic: 'Contextual Synonyms',
    targetWord: 'feasible',
    prompt:
      'In the sentence: "Converting the old train depot into a community center is financially feasible," the word "feasible" is closest in meaning to:',
    options: [
      'practical and achievable',
      'legally prohibited',
      'emotionally stressful',
      'historically inaccurate',
    ],
    correctIndex: 0,
    explanation:
      '"Feasible" means possible and practical to do easily or conveniently given available resources.',
    turkishExplanation:
      '"Feasible" uygulanabilir, pratik ve gerçekleştirilebilir anlamına gelir.',
  },
  {
    id: 'v-p2-2',
    part: 2,
    cefr: 'B1',
    topic: 'Contextual Synonyms',
    targetWord: 'gradually',
    prompt:
      'In the sentence: "Over the past decade, solar panel prices have gradually declined," the word "gradually" is closest in meaning to:',
    options: ['suddenly', 'step by step', 'barely', 'temporarily'],
    correctIndex: 1,
    explanation: '"Gradually" means slowly over a period of time, or step by step.',
    turkishExplanation:
      '"Gradually" zaman içinde yavaş yavaş, kademeli olarak demektir.',
  },
  {
    id: 'v-p2-3',
    part: 2,
    cefr: 'B2',
    topic: 'Contextual Synonyms',
    targetWord: 'essential',
    prompt:
      'In the sentence: "Clear labeling is essential for preventing laboratory mix-ups," the word "essential" is closest in meaning to:',
    options: ['optional', 'indispensable', 'expensive', 'confusing'],
    correctIndex: 1,
    explanation: '"Essential" means absolutely necessary or indispensable.',
    turkishExplanation:
      '"Essential" vazgeçilmez, kesinlikle gerekli (indispensable) anlamındadır.',
  },
  {
    id: 'v-p2-4',
    part: 2,
    cefr: 'B2',
    topic: 'Contextual Synonyms',
    targetWord: 'reluctant',
    prompt:
      'In the sentence: "Many small shops were reluctant to adopt cashless payments at first," the word "reluctant" is closest in meaning to:',
    options: ['eager', 'unwilling', 'proud', 'qualified'],
    correctIndex: 1,
    explanation: '"Reluctant" means hesitant or unwilling to do something.',
    turkishExplanation:
      '"Reluctant" isteksiz, tereddütlü (unwilling) anlamına gelir.',
  },
  ...EXTRA_VOCABULARY_QUESTIONS,
];

// LISTENING: Exact 2026 iTEP Essential Structure
// Part 1: 5 short conversations
// Part 2: 2 longer dialogues / announcements
// Part 3: 1 2–4 minute lecture (5 MCQs)
export const LISTENING_TRACKS: ListeningTrack[] = [
  // PART 1 (5 Short Conversations)
  {
    id: 'l-p1-1',
    part: 1,
    cefr: 'A2',
    title: 'Short Conversation 1: Library Printing Desk',
    context: 'Part 1 (1/5) · Short Campus Conversation',
    speakers: [
      { name: 'Maya', voice: 'Kore', style: 'Polite university student' },
      { name: 'Clerk', voice: 'Charon', style: 'Helpful campus desk clerk' },
    ],
    dialogue: [
      {
        speaker: 'Maya',
        voice: 'Kore',
        style: 'Polite university student',
        text: 'Excuse me, I sent my lab report to the color printer five minutes ago, but nothing came out.',
      },
      {
        speaker: 'Clerk',
        voice: 'Charon',
        style: 'Helpful campus desk clerk',
        text: 'Let me check the queue. Oh, the second-floor color printer is out of toner right now, so jobs were automatically routed to the science hall.',
      },
      {
        speaker: 'Maya',
        voice: 'Kore',
        style: 'Polite university student',
        text: 'Oh, thanks for letting me know. I will walk over there before my two o’clock class.',
      },
    ],
    questions: [
      {
        id: 'l-p1-1-q1',
        prompt: 'Why did Maya’s lab report fail to print on the second floor?',
        options: [
          'She forgot to pay the printing fee.',
          'The printer ran out of toner and redirected jobs.',
          'Her computer lost its wireless connection.',
          'The library closed for afternoon maintenance.',
        ],
        correctIndex: 1,
        explanation:
          'The clerk states that the second-floor color printer is out of toner, so jobs were automatically routed to the science hall.',
        turkishExplanation:
          'Görevli, ikinci kattaki renkli yazıcının tonerinin bittiğini ve çıktıların otomatik olarak fen binasına yönlendirildiğini söylüyor.',
      },
    ],
  },
  {
    id: 'l-p1-2',
    part: 1,
    cefr: 'B1',
    title: 'Short Conversation 2: Project Deadline Shift',
    context: 'Part 1 (2/5) · Short Workplace Conversation',
    speakers: [
      { name: 'Elena', voice: 'Zephyr', style: 'Organized team lead' },
      { name: 'David', voice: 'Puck', style: 'Focused analyst' },
    ],
    dialogue: [
      {
        speaker: 'Elena',
        voice: 'Zephyr',
        style: 'Organized team lead',
        text: 'David, did you see the email from the marketing director? Our client workshop moved from Thursday afternoon to Friday morning.',
      },
      {
        speaker: 'David',
        voice: 'Puck',
        style: 'Focused analyst',
        text: 'Really? That actually gives me extra time to double-check the regional survey charts before we present.',
      },
    ],
    questions: [
      {
        id: 'l-p1-2-q1',
        prompt: 'How does David react to the schedule change?',
        options: [
          'He is worried he will miss another meeting.',
          'He welcomes the extra time to review the charts.',
          'He asks Elena to present the charts alone.',
          'He thinks the email was sent to the wrong team.',
        ],
        correctIndex: 1,
        explanation:
          'David says the change "actually gives me extra time to double-check the regional survey charts."',
        turkishExplanation:
          'David bu değişikliğin kendisine sunumdan önce anket grafiklerini tekrar kontrol etmesi için ekstra zaman kazandırdığını söyleyerek olumlu karşılıyor.',
      },
    ],
  },
  {
    id: 'l-p1-3',
    part: 1,
    cefr: 'A2',
    title: 'Short Conversation 3: Cafeteria Meal Plan Balance',
    context: 'Part 1 (3/5) · Short Campus Conversation',
    speakers: [
      { name: 'Liam', voice: 'Puck', style: 'Friendly student' },
      { name: 'Cashier', voice: 'Kore', style: 'Helpful cafeteria cashier' },
    ],
    dialogue: [
      {
        speaker: 'Liam',
        voice: 'Puck',
        style: 'Friendly student',
        text: 'Hi, could you check my meal card balance? It declined when I tried to buy coffee this morning.',
      },
      {
        speaker: 'Cashier',
        voice: 'Kore',
        style: 'Helpful cafeteria cashier',
        text: 'Sure. You still have forty dollars left, but your card was flagged because you replaced your student ID yesterday. Let me activate the new barcode.',
      },
    ],
    questions: [
      {
        id: 'l-p1-3-q1',
        prompt: 'Why was Liam’s meal card declined earlier?',
        options: [
          'He had spent all of his monthly funds.',
          'His replacement student ID barcode was not activated yet.',
          'The cafeteria registers were offline for updates.',
          'Coffee purchases are excluded from the meal plan.',
        ],
        correctIndex: 1,
        explanation:
          'The cashier explains he still has forty dollars, but the card was flagged until the new ID barcode is activated.',
        turkishExplanation:
          'Kasiyer kartta 40 dolar bakiye olduğunu ancak yeni öğrenci kimliğindeki barkod henüz aktifleştirilmediği için reddedildiğini açıklıyor.',
      },
    ],
  },
  {
    id: 'l-p1-4',
    part: 1,
    cefr: 'B1',
    title: 'Short Conversation 4: Conference Room AV Setup',
    context: 'Part 1 (4/5) · Short Office Conversation',
    speakers: [
      { name: 'Nora', voice: 'Zephyr', style: 'Prepared presenter' },
      { name: 'Tech', voice: 'Charon', style: 'Calm IT support specialist' },
    ],
    dialogue: [
      {
        speaker: 'Nora',
        voice: 'Zephyr',
        style: 'Prepared presenter',
        text: 'We have twenty guests joining by video in ten minutes, and the wall monitor keeps flickering whenever I plug in my laptop.',
      },
      {
        speaker: 'Tech',
        voice: 'Charon',
        style: 'Calm IT support specialist',
        text: 'That adapter cable is loose. Here, connect directly with the HDMI cord on the podium and switch the input to Channel Two.',
      },
    ],
    questions: [
      {
        id: 'l-p1-4-q1',
        prompt: 'What does the IT specialist advise Nora to do?',
        options: [
          'Move the meeting to a smaller conference room',
          'Restart her laptop and wait ten minutes',
          'Use the podium HDMI cord and select Channel Two',
          'Send the presentation slides to guests by email',
        ],
        correctIndex: 2,
        explanation:
          'The tech tells Nora to connect directly with the HDMI cord on the podium and switch the input to Channel Two.',
        turkishExplanation:
          'BT uzmanı, kürsüdeki HDMI kablosunu doğrudan bağlayıp girişi Channel Two seçeneğine almasını öneriyor.',
      },
    ],
  },
  {
    id: 'l-p1-5',
    part: 1,
    cefr: 'B2',
    title: 'Short Conversation 5: Research Grant Budget Revision',
    context: 'Part 1 (5/5) · Short Academic Conversation',
    speakers: [
      { name: 'Hannah', voice: 'Kore', style: 'Graduate researcher' },
      { name: 'Prof', voice: 'Fenrir', style: 'Experienced faculty advisor' },
    ],
    dialogue: [
      {
        speaker: 'Hannah',
        voice: 'Kore',
        style: 'Graduate researcher',
        text: 'Professor, our fieldwork travel cost came in fifteen percent under budget. Can we apply the leftover amount toward lab sensors?',
      },
      {
        speaker: 'Prof',
        voice: 'Fenrir',
        style: 'Experienced faculty advisor',
        text: 'Usually yes, as long as we file a reallocation memo with the grants office at least two weeks before the fiscal quarter closes.',
      },
    ],
    questions: [
      {
        id: 'l-p1-5-q1',
        prompt: 'What must happen before Hannah can spend the remaining travel funds on lab sensors?',
        options: [
          'They must submit a reallocation memo two weeks before the quarter ends.',
          'Hannah has to return fifteen percent of the grant to the sponsor.',
          'The sensors must be borrowed from another university department.',
          'They must wait until next year’s fiscal cycle begins.',
        ],
        correctIndex: 0,
        explanation:
          'The professor says leftover funds can be used if they file a reallocation memo at least two weeks before the quarter closes.',
        turkishExplanation:
          'Profesör, çeyrek dönem bitmeden en az iki hafta önce bütçe aktarım formu (reallocation memo) verilmesi şartıyla kalan paranın kullanılabileceğini söylüyor.',
      },
    ],
  },

  // PART 2 (2 Longer Dialogues / Announcements)
  {
    id: 'l-p2-1',
    part: 2,
    cefr: 'B1',
    title: 'Dialogue 1: Internship Orientation & Transit Stipend',
    context: 'Part 2 (1/2) · Extended Campus Advisor Dialogue',
    speakers: [
      { name: 'Advisor', voice: 'Kore', style: 'Warm, clear academic advisor' },
      { name: 'Tariq', voice: 'Puck', style: 'Eager undergraduate student' },
    ],
    dialogue: [
      {
        speaker: 'Advisor',
        voice: 'Kore',
        style: 'Warm, clear academic advisor',
        text: 'Good morning, Tariq. Before your summer internship starts next Monday, we need to finalize two quick forms.',
      },
      {
        speaker: 'Tariq',
        voice: 'Puck',
        style: 'Eager undergraduate student',
        text: 'Sure! I already uploaded my signed employer agreement. Is the second one for the transit pass?',
      },
      {
        speaker: 'Advisor',
        voice: 'Kore',
        style: 'Warm, clear academic advisor',
        text: 'Yes, exactly. Students commuting more than ten kilometers qualify for a monthly rail stipend, provided they submit receipts by the fifth of each month. Also, remember that your mid-term reflection log is due on July fifteenth.',
      },
      {
        speaker: 'Tariq',
        voice: 'Puck',
        style: 'Eager undergraduate student',
        text: 'Got it. My commute is about fourteen kilometers by train, so I will save my digital passes from day one and mark July fifteenth on my calendar.',
      },
    ],
    questions: [
      {
        id: 'l-p2-1-q1',
        prompt: 'What has Tariq already completed before this meeting?',
        options: [
          'Submitted his first monthly rail receipt',
          'Uploaded his signed employer agreement',
          'Purchased a semester parking permit',
          'Attended the company safety training',
        ],
        correctIndex: 1,
        explanation: 'Tariq mentions, "I already uploaded my signed employer agreement."',
        turkishExplanation: 'Tariq imzalı işveren sözleşmesini zaten yüklediğini belirtiyor.',
      },
      {
        id: 'l-p2-1-q2',
        prompt: 'What condition must Tariq meet to receive the monthly rail stipend?',
        options: [
          'Work at least thirty hours per week on campus',
          'Commute more than ten kilometers and submit receipts by the fifth',
          'Live in university housing during the summer term',
          'Share rides with another intern from his department',
        ],
        correctIndex: 1,
        explanation:
          'The advisor explains the 10-kilometer minimum distance and the requirement to submit receipts by the 5th of each month.',
        turkishExplanation:
          'Danışman, 10 kilometreden fazla yol gidilmesi ve her ayın 5’ine kadar fiş/biletlerin sunulması gerektiğini belirtiyor.',
      },
      {
        id: 'l-p2-1-q3',
        prompt: 'What deadline does the advisor remind Tariq about for his coursework?',
        options: [
          'Submitting his mid-term reflection log on July 15',
          'Signing a new employer agreement on Monday',
          'Returning his campus locker key in August',
          'Attending a career fair on June 5',
        ],
        correctIndex: 0,
        explanation:
          'The advisor reminds Tariq that his mid-term reflection log is due on July 15.',
        turkishExplanation:
          'Danışman, ara dönem değerlendirme günlüğünün (mid-term reflection log) 15 Temmuz’da teslim edilmesi gerektiğini hatırlatıyor.',
      },
    ],
  },
  {
    id: 'l-p2-2',
    part: 2,
    cefr: 'B2',
    title: 'Announcement 2: Building Access & Smart Shuttle Schedule',
    context: 'Part 2 (2/2) · Extended Campus Operations Announcement',
    speakers: [
      { name: 'Coordinator', voice: 'Charon', style: 'Clear, authoritative operations announcer' },
    ],
    dialogue: [
      {
        speaker: 'Coordinator',
        voice: 'Charon',
        style: 'Clear, authoritative operations announcer',
        text: 'Attention students and staff in the North Engineering Complex. Beginning this Monday, November thirtieth, Facilities Management will modernize the badge readers at the east courtyard entrance. During the five-day upgrade, the east doors will remain locked between eight a.m. and four p.m., so please use the west plaza lobby or the underground skybridge from the library. In addition, the electric campus shuttle will shift its evening departure point from Elm Street to the Science Plaza roundabout to reduce traffic congestion near construction barriers. Morning shuttle intervals remain unchanged at every twelve minutes, while evening service after six p.m. will run every twenty minutes. Finally, bicycle racks outside the east doors are temporarily relocated beside the tennis courts; any bicycles remaining at the east rack after Sunday night will be moved to campus security storage for safekeeping.',
      },
    ],
    questions: [
      {
        id: 'l-p2-2-q1',
        prompt: 'Why will the east courtyard entrance be locked during daytime hours next week?',
        options: [
          'The courtyard pavement is being repainted.',
          'Badge readers are being upgraded.',
          'Construction vehicles blocked the library skybridge.',
          'Campus security is holding an emergency drill.',
        ],
        correctIndex: 1,
        explanation:
          'Facilities Management is modernizing the badge readers at the east courtyard entrance for five days.',
        turkishExplanation:
          'Doğu avlu girişindeki kart okuyucuların beş gün boyunca yenileneceği belirtiliyor.',
      },
      {
        id: 'l-p2-2-q2',
        prompt: 'How often will the evening shuttle operate after 6:00 p.m.?',
        options: [
          'Every ten minutes',
          'Every twelve minutes',
          'Every twenty minutes',
          'Once per hour',
        ],
        correctIndex: 2,
        explanation:
          'Morning shuttles run every 12 minutes, whereas evening service after 6 p.m. runs every 20 minutes.',
        turkishExplanation:
          'Sabah servisleri 12 dakikada bir kalırken, akşam 18:00 sonrası servislerin 20 dakikada bir kalkacağı belirtiliyor.',
      },
      {
        id: 'l-p2-2-q3',
        prompt: 'Where should cyclists park their bikes temporarily during the upgrade?',
        options: [
          'Inside the west plaza lobby',
          'Beside the tennis courts',
          'At the Elm Street bus stop',
          'Near the Science Plaza roundabout',
        ],
        correctIndex: 1,
        explanation:
          'Bicycle racks outside the east doors are temporarily relocated beside the tennis courts.',
        turkishExplanation:
          'Bisiklet park yerlerinin geçici olarak tenis kortlarının yanına taşındığı söyleniyor.',
      },
    ],
  },

  // PART 3 (1 2–4 Minute Academic Lecture with 5 MCQs)
  {
    id: 'l-p3-1',
    part: 3,
    cefr: 'B2',
    title: 'Lecture: Cool Pavements, Albedo Physics & Urban Microclimates',
    context: 'Part 3 (1/1) · 2–4 Minute Academic Lecture (Environmental Engineering)',
    speakers: [
      { name: 'Professor', voice: 'Charon', style: 'Measured, engaging university lecturer' },
    ],
    dialogue: [
      {
        speaker: 'Professor',
        voice: 'Charon',
        style: 'Measured, engaging university lecturer',
        text: 'Good morning, everyone. Today we are continuing our unit on urban environmental engineering by examining why dense city centers consistently record temperatures three to five degrees Celsius warmer than surrounding rural farmland—a phenomenon known as the urban heat island effect. To understand why this happens, look closely at the materials covering modern cities. Dark asphalt roadways and tar-and-gravel rooftops have very low albedo, meaning they reflect very little sunlight. Conventional blacktop absorbs up to ninety percent of incoming solar radiation throughout the afternoon, storing thermal energy deep inside the pavement layers and releasing that heat slowly into the night air long after sunset. That delayed heat release prevents neighborhoods from cooling down overnight, which drives up evening air-conditioning demand and puts older residents at heightened health risk during summer heatwaves. One practical engineering response gaining momentum in 2026 municipal planning is the deployment of high-albedo, or reflective, cool pavements. By applying light-toned mineral coatings or porous cement blends over existing streets, engineers can raise solar reflectance from roughly ten percent to thirty-five or even forty percent. Multi-year field trials in Phoenix, Los Angeles, and Athens measured pavement surface temperature drops of up to six degrees Celsius during peak afternoon sunlight. However—and this is a crucial design limitation we must evaluate—reflective pavements are not a universal cure-all. In narrow, canyon-like pedestrian corridors lined with tall glass buildings, overly bright street coatings can bounce shortwave sunlight horizontally onto sidewalks, storefronts, and pedestrians themselves, unintentionally increasing thermal discomfort at eye level even while the asphalt underneath stays cooler. Moreover, untreated coatings in high-traffic bus lanes gradually lose reflectivity as rubber tire dust accumulates unless cities schedule periodic street washing. Therefore, urban climatologists now recommend an integrated strategy: applying moderate-albedo coatings primarily on wide, unshaded plazas and parking lots while pairing residential streets with dense deciduous tree canopies. Trees intercept sunlight before it ever hits the ground and cool the air naturally through evapotranspiration. When shaded canopies and selective cool pavements work together, cities achieve lower surface temperatures, cleaner air, and measurable energy savings without creating street-level glare.',
      },
    ],
    questions: [
      {
        id: 'l-p3-1-q1',
        prompt: 'What is the primary focus of the professor’s lecture?',
        options: [
          'How rural farms conserve soil moisture during summer droughts',
          'The mechanisms, benefits, and design limits of reflective urban pavements',
          'Why glass skyscrapers are replacing historic brick architecture',
          'How asphalt is manufactured using recycled rubber tires',
        ],
        correctIndex: 1,
        explanation:
          'The lecture examines how urban heat islands form, how high-albedo cool pavements reduce surface heat, and why they must be paired with shade due to street-level glare and maintenance limits.',
        turkishExplanation:
          'Ders; kentsel ısı adasının nasıl oluştuğunu, yüksek yansıtıcılı serin yol kaplamalarının faydalarını ve tasarım/bakım sınırlarını ele alıyor.',
      },
      {
        id: 'l-p3-1-q2',
        prompt: 'According to the lecturer, why do dense city centers remain warm even after sunset?',
        options: [
          'Nighttime traffic exhaust traps warm air near rooftops.',
          'Dark pavements absorb up to 90% of solar radiation and release it slowly at night.',
          'Tree canopies block cool rural breezes from entering avenues.',
          'Air-conditioning units pump cold air into underground tunnels.',
        ],
        correctIndex: 1,
        explanation:
          'Conventional blacktop absorbs up to 90% of solar radiation during the afternoon and slowly radiates stored heat after sunset.',
        turkishExplanation:
          'Koyu asfalt gündüz güneş ışığının %90’ına kadarını soğurup ısıyı depolar ve gün batımından sonra gece havasına yavaşça geri salar.',
      },
      {
        id: 'l-p3-1-q3',
        prompt: 'What surface temperature reduction was observed in field trials in Phoenix and Athens?',
        options: [
          'Up to two degrees Celsius',
          'Up to six degrees Celsius',
          'Nearly fifteen degrees Celsius',
          'Roughly thirty-five degrees Celsius',
        ],
        correctIndex: 1,
        explanation:
          'The professor notes that multi-year field trials in Phoenix, Los Angeles, and Athens measured surface temperature drops of up to 6°C.',
        turkishExplanation:
          'Phoenix, Los Angeles ve Atina’daki saha denemelerinde yüzey sıcaklığının 6°C’ye kadar düştüğü ölçülmüştür.',
      },
      {
        id: 'l-p3-1-q4',
        prompt: 'What unintended problem can arise when high-albedo coatings are used in narrow, glass-lined streets?',
        options: [
          'They crack rapidly during winter freeze cycles.',
          'They reflect sunlight horizontally onto sidewalks and warm pedestrians.',
          'They prevent rainwater from draining into storm sewers.',
          'They increase street noise from heavy delivery trucks.',
        ],
        correctIndex: 1,
        explanation:
          'In narrow corridors lined with glass buildings, overly bright coatings bounce sunlight horizontally onto sidewalks and pedestrians, raising thermal discomfort.',
        turkishExplanation:
          'Cam binalarla çevrili dar sokaklarda aşırı parlak kaplamalar güneş ışığını yatay olarak kaldırımlara ve yayaların üzerine yansıtarak rahatsızlığı artırabilir.',
      },
      {
        id: 'l-p3-1-q5',
        prompt: 'What combined approach do urban climatologists recommend at the end of the lecture?',
        options: [
          'Replacing all city roads with unpaved gravel paths',
          'Painting every skyscraper roof black to absorb glare',
          'Using moderate-albedo coatings on wide open lots alongside tree canopy shade on streets',
          'Banning public buses from reflective pavement zones',
        ],
        correctIndex: 2,
        explanation:
          'Climatologists recommend moderate-albedo coatings on wide unshaded plazas/lots combined with deciduous tree canopies along residential streets.',
        turkishExplanation:
          'İklim bilimciler geniş gölgesiz alanlarda orta düzey yansıtıcı kaplama, sokaklarda ise yapraklı ağaç gölgelemesi ile birlikte karma bir strateji öneriyor.',
      },
    ],
  },
  ...EXTRA_LISTENING_TRACKS,
];

export const READING_PASSAGES: ReadingPassage[] = [
  // PART 1: Low-Intermediate (~130 words, 4 MCQs)
  {
    id: 'r-p1-1',
    part: 1,
    cefr: 'A2',
    title: 'Community Bike-Repair Clinics',
    topic: 'Civic Programs',
    paragraphs: [
      'Every Saturday morning from April through October, the Riverview Neighborhood Center hosts a free bicycle-repair clinic in its courtyard. Trained volunteers bring floor pumps, tire levers, and spare brake cables so local commuters can keep their bikes safe without paying high shop fees.',
      'Participants do not simply drop off their bicycles and wait. Instead, volunteers guide each rider through basic maintenance tasks, such as checking chain tension, adjusting seat height, and patching a flat inner tube. Because tools are shared among several tables, visitors are asked to sign in upon arrival and clean any wrenches they borrow. Organizers say this hands-on approach builds confidence among new cyclists and reduces waste by keeping older bikes on the road longer.',
    ],
    questions: [
      {
        id: 'r-p1-1-q1',
        prompt: 'When does the bicycle-repair clinic operate?',
        options: [
          'Every weekday evening year-round',
          'Saturday mornings from April to October',
          'Only on the first Sunday of each month',
          'During winter school holidays',
        ],
        correctIndex: 1,
        explanation:
          'The first sentence states the clinic runs every Saturday morning from April through October.',
        turkishExplanation:
          'İlk cümlede kliniğin Nisan’dan Ekim’e kadar her cumartesi sabahı düzenlendiği belirtiliyor.',
      },
      {
        id: 'r-p1-1-q2',
        prompt: 'What items do volunteers bring to the clinic?',
        options: [
          'Brand-new electric bicycles for rent',
          'Floor pumps, tire levers, and spare brake cables',
          'Printed traffic maps and riding helmets',
          'Snacks and bottled water for commuters',
        ],
        correctIndex: 1,
        explanation:
          'Paragraph 1 states volunteers bring floor pumps, tire levers, and spare brake cables.',
        turkishExplanation:
          'Birinci paragrafta gönüllülerin ayak pompası, lastik levyesi ve yedek fren kablosu getirdiği yazıyor.',
      },
      {
        id: 'r-p1-1-q3',
        prompt: 'What are visitors asked to do when using shared tools?',
        options: [
          'Pay a small refundable cash deposit',
          'Sign in on arrival and clean borrowed wrenches',
          'Leave their bicycles overnight in the courtyard',
          'Bring their own spare inner tubes from home',
        ],
        correctIndex: 1,
        explanation:
          'Paragraph 2 notes visitors are asked to sign in upon arrival and clean any wrenches they borrow.',
        turkishExplanation:
          'Ziyaretçilerden geldiklerinde kayıt yaptırmaları ve ödünç aldıkları anahtarları temizlemeleri isteniyor.',
      },
      {
        id: 'r-p1-1-q4',
        prompt: 'Why do volunteers teach riders to repair their own bikes?',
        options: [
          'To charge a higher workshop fee',
          'To build cyclists’ confidence and extend bike lifespan',
          'Because volunteers are not allowed to touch brakes',
          'To advertise a nearby commercial bicycle store',
        ],
        correctIndex: 1,
        explanation:
          'Paragraph 2 explains that the hands-on approach builds confidence and keeps older bikes on the road longer.',
        turkishExplanation:
          'İkinci paragraf, uygulamalı yöntemin yeni bisikletçilere özgüven kazandırdığını ve eski bisikletlerin ömrünü uzattığını anlatıyor.',
      },
    ],
  },

  // PART 2: Intermediate (~190 words, 4 MCQs)
  {
    id: 'r-p2-1',
    part: 2,
    cefr: 'B1',
    title: 'Micro-Libraries in Transit Hubs',
    topic: 'Education & Public Spaces',
    paragraphs: [
      'Over the past few years, several regional rail authorities have partnered with municipal libraries to install compact digital and print lending kiosks inside commuter stations. Travelers waiting for delayed trains can scan a transit card to borrow a paperback novel or download an audiobook directly to their phones.',
      'Unlike traditional library branches that require large budgets and dedicated staff, these automated kiosks occupy less than four square meters and restock weekly based on local borrowing trends. Data from pilot stations in Rotterdam and Toronto revealed that nearly forty percent of kiosk users had not visited a physical public library in over a year.',
      'Library directors view the kiosks not as replacements for neighborhood reading rooms, but as accessible gateways. After borrowing a travel guide or short-story collection during their commute, many first-time users subsequently register for full library memberships to access research databases and evening workshops.',
    ],
    questions: [
      {
        id: 'r-p2-1-q1',
        prompt: 'How do commuters borrow items from the station kiosks?',
        options: [
          'By paying a refundable cash deposit to a station guard',
          'By scanning a transit card at the automated kiosk',
          'By mailing a written application to city hall',
          'By exchanging one of their own personal books',
        ],
        correctIndex: 1,
        explanation:
          'Paragraph 1 notes that travelers can scan a transit card to borrow a book or download an audiobook.',
        turkishExplanation:
          'İlk paragrafta yolcuların ulaşım kartlarını okutarak kitap veya sesli kitap ödünç alabildiği belirtiliyor.',
      },
      {
        id: 'r-p2-1-q2',
        prompt: 'How do the automated kiosks differ from traditional library branches?',
        options: [
          'They require more full-time staff to operate.',
          'They occupy under four square meters and restock weekly by demand.',
          'They only lend printed newspapers and maps.',
          'They are restricted to university students.',
        ],
        correctIndex: 1,
        explanation:
          'Paragraph 2 explains the kiosks occupy less than four square meters and restock weekly based on local borrowing trends.',
        turkishExplanation:
          'Otomatik kioskların 4 metrekareden az yer kapladığı ve yerel ödünç alma eğilimlerine göre haftalık yenilendiği belirtiliyor.',
      },
      {
        id: 'r-p2-1-q3',
        prompt: 'What did data from Rotterdam and Toronto show about kiosk users?',
        options: [
          'Most users preferred printed newspapers over novels.',
          'Nearly 40% had not visited a traditional library in over a year.',
          'Commuters rarely returned paperbacks on time.',
          'Audio downloads failed in underground stations.',
        ],
        correctIndex: 1,
        explanation:
          'Paragraph 2 explicitly states that nearly 40% of kiosk users had not visited a physical library in over a year.',
        turkishExplanation:
          'İkinci paragraf, kullanıcıların yaklaşık %40’ının bir yıldan uzun süredir fiziksel bir halk kütüphanesine gitmediğini gösteriyor.',
      },
      {
        id: 'r-p2-1-q4',
        prompt: 'In paragraph 3, the word "subsequently" is closest in meaning to:',
        options: ['afterward', 'accidentally', 'reluctantly', 'rarely'],
        correctIndex: 0,
        explanation:
          '"Subsequently" means afterward or later in sequence, after borrowing from the kiosk.',
        turkishExplanation: '"Subsequently" daha sonrasında, ardından (afterward) anlamına gelir.',
      },
    ],
  },

  // PART 3: Upper-Intermediate Academic Passage (~435 words, 6 MCQs)
  {
    id: 'r-p3-1',
    part: 3,
    cefr: 'B2',
    title: 'Attention Residue and Deep Work in Hybrid Offices',
    topic: 'Cognitive Psychology & Workplace',
    paragraphs: [
      'When remote and hybrid work arrangements expanded rapidly across global industries, many managers assumed that eliminating daily commutes would automatically boost employee concentration. Yet organizational surveys consistently reveal a paradox: knowledge workers often feel busier than ever while completing fewer complex analytical tasks.',
      'Cognitive psychologist Sophie Leroy offers a compelling explanation through a phenomenon she calls "attention residue." Whenever a worker switches abruptly from drafting a financial proposal to checking an urgent chat notification, part of their cognitive capacity remains anchored to the unfinished proposal. Even if the interruption lasts only twenty seconds, re-establishing deep focus can require ten to fifteen minutes. Over an eight-hour workday, repeated task-switching creates a cumulative cognitive tax that leaves workers exhausted without producing commensurate output.',
      'In traditional open-plan offices, interruptions were largely visual and auditory—a colleague walking past a desk or a phone ringing nearby. Hybrid teams have replaced physical interruptions with asynchronous digital pings across email, project boards, and messaging channels. Because employees feel pressured to signal responsiveness while working remotely, they check notifications far more frequently than necessary, fragmenting their workday into short, shallow intervals.',
      'Forward-thinking companies are testing structural remedies rather than blaming individual willpower. Several engineering and design teams now enforce "quiet core hours" between 9:00 a.m. and noon, during which internal chat channels are muted and non-urgent meetings are prohibited. Early productivity audits indicate that protecting a single uninterrupted three-hour block lowers reported burnout and improves code and report accuracy without extending total working hours. As one software director noted, uninterrupted focus is no longer a personal luxury—it is an organizational infrastructure choice.',
    ],
    questions: [
      {
        id: 'r-p3-1-q1',
        prompt: 'What paradox do organizational surveys highlight in paragraph 1?',
        options: [
          'Employees miss commuting because trains helped them read.',
          'Workers feel busier without commutes yet accomplish fewer complex tasks.',
          'Remote workers take longer lunch breaks than office staff.',
          'Managers prefer handwritten reports over digital spreadsheets.',
        ],
        correctIndex: 1,
        explanation:
          'Paragraph 1 explains that despite eliminating commutes, workers feel busier while completing fewer complex analytical tasks.',
        turkishExplanation:
          'İlk paragraf, işe gidiş geliş ortadan kalkmasına rağmen çalışanların kendilerini daha meşgul hissedip daha az karmaşık analiz işi bitirebildikleri çelişkiyi vurguluyor.',
      },
      {
        id: 'r-p3-1-q2',
        prompt: 'According to Sophie Leroy, what happens during "attention residue"?',
        options: [
          'Workers forget their passwords after taking vacations.',
          'Part of a worker’s focus stays attached to a previous unfinished task.',
          'Digital screens cause eye strain after three hours.',
          'Employees remember conversations better than written notes.',
        ],
        correctIndex: 1,
        explanation:
          'Paragraph 2 defines attention residue as cognitive capacity remaining anchored to an unfinished task after an abrupt switch.',
        turkishExplanation:
          'İkinci paragrafa göre dikkat kalıntısı (attention residue), görev değişiminden sonra zihnin bir kısmının önceki bitmemiş görevde takılı kalmasıdır.',
      },
      {
        id: 'r-p3-1-q3',
        prompt: 'In paragraph 2, the word "commensurate" is closest in meaning to:',
        options: ['proportionate', 'temporary', 'unnoticed', 'repetitive'],
        correctIndex: 0,
        explanation:
          '"Commensurate" means matching in size, degree, or proportion—here meaning output matching the worker’s exhaustion.',
        turkishExplanation:
          '"Commensurate" harcanan efora oranla eşdeğer, orantılı (proportionate) anlamına gelir.',
      },
      {
        id: 'r-p3-1-q4',
        prompt: 'Why do remote workers check messaging notifications so often, according to paragraph 3?',
        options: [
          'Their laptops automatically refresh every twenty seconds.',
          'They feel pressured to prove they are responsive.',
          'They lack access to printed company manuals.',
          'Project boards delete unread messages after noon.',
        ],
        correctIndex: 1,
        explanation:
          'Paragraph 3 states employees feel pressured to signal responsiveness while working remotely.',
        turkishExplanation:
          'Üçüncü paragrafta uzaktan çalışanların aktif ve ulaşılabilir olduklarını gösterme baskısı hissettikleri belirtiliyor.',
      },
      {
        id: 'r-p3-1-q5',
        prompt: 'What benefit did early audits show for "quiet core hours"?',
        options: [
          'Higher accuracy and lower burnout without longer hours',
          'Reduced office electricity bills during summer months',
          'Faster hiring of junior software engineers',
          'Complete elimination of all team meetings',
        ],
        correctIndex: 0,
        explanation:
          'Paragraph 4 reports that protecting a three-hour block lowers reported burnout and improves accuracy without extending work hours.',
        turkishExplanation:
          'Son paragrafta kesintisiz 3 saatlik bloğun çalışma süresini uzatmadan tükenmişliği azalttığı ve doğruluğu artırdığı belirtiliyor.',
      },
      {
        id: 'r-p3-1-q6',
        prompt: 'What can be inferred from the software director’s remark at the end of the passage?',
        options: [
          'Companies must design policies for deep focus rather than relying solely on employee discipline.',
          'Employees should silence all notifications for the entire eight-hour workday.',
          'Physical offices are always more productive than hybrid work arrangements.',
          'Messaging apps should be removed from company laptops permanently.',
        ],
        correctIndex: 0,
        explanation:
          'Calling focus "an organizational infrastructure choice" reinforces that structural company policies—not just personal willpower—enable deep work.',
        turkishExplanation:
          'Odaklanmayı "kurumsal bir altyapı tercihi" olarak tanımlamak, sadece bireysel iradeye değil şirket politikalarına ihtiyaç olduğunu gösterir.',
      },
    ],
  },
  ...EXTRA_READING_PASSAGES,
];

export const WRITING_PROMPTS: WritingPrompt[] = [
  {
    id: 'w-p1-1',
    part: 1,
    cefr: 'B1',
    title: 'Part 1 · Functional Email: Rescheduling a Team Workshop',
    prompt:
      'You are organizing a 90-minute training workshop for your department on Wednesday morning, but the main conference room’s projector is out of order. Write a short, polite email (50–75 words) to your colleagues explaining the issue, proposing a new room or time, and asking them to confirm.',
    minWords: 50,
    maxWords: 75,
    timeLimitSeconds: 300,
    turkishHint:
      'İpucu (Part 1): Kısa, net ve profesyonel bir e-posta yazın (50–75 kelime). Sorunu açıklayın, alternatif oda/saat önerin ve onay isteyin.',
  },
  {
    id: 'w-p1-2',
    part: 1,
    cefr: 'B1',
    title: 'Part 1 · Functional Note: Requesting an Assignment Extension',
    prompt:
      'Because you were selected to represent your university at a regional seminar this Friday, you need two extra days to submit your research summary. Write a polite, concise message (50–75 words) to your instructor explaining the reason and proposing a Monday submission.',
    minWords: 50,
    maxWords: 75,
    timeLimitSeconds: 300,
    turkishHint:
      'İpucu (Part 1): Kibar bir üslupla gerekçenizi (seminer katılımı) belirtin ve Pazartesi günü teslim için onay isteyin (50–75 kelime).',
  },
  {
    id: 'w-p2-1',
    part: 2,
    cefr: 'B2',
    title: 'Part 2 · Opinion Essay: Four-Day Workweek vs. Standard Five-Day Schedule',
    prompt:
      'Some organizations are adopting a four-day workweek with longer daily hours, while others prefer keeping a traditional five-day schedule with shorter shifts. Which arrangement do you think benefits both employees and companies more? Support your position with clear reasons and specific examples (175–225 words).',
    minWords: 175,
    maxWords: 225,
    timeLimitSeconds: 1200,
    turkishHint:
      'İpucu (Part 2): Giriş (net tez cümlesi), 2 gelişme paragrafı (örnekli nedenler) ve kısa bir sonuç yazın. 175–225 kelime aralığında kalmaya dikkat edin.',
  },
  {
    id: 'w-p2-2',
    part: 2,
    cefr: 'B2',
    title: 'Part 2 · Opinion Essay: Practical Internships Before University Graduation',
    prompt:
      'Some universities require every undergraduate student to complete a supervised internship before graduating, whereas others keep internships optional so students can focus strictly on academic coursework. Should practical internships be mandatory for all majors? Explain your position with clear reasons and examples (175–225 words).',
    minWords: 175,
    maxWords: 225,
    timeLimitSeconds: 1200,
    turkishHint:
      'İpucu (Part 2): Görüşünüzü net biçimde savunun; iş deneyimi, zaman yönetimi veya akademik odaklanma açısından iki somut örnek verin (175–225 kelime).',
  },
  ...EXTRA_WRITING_PROMPTS,
];

export const SPEAKING_PROMPTS: SpeakingPrompt[] = [
  {
    id: 's-p1-1',
    part: 1,
    cefr: 'B1',
    title: 'Part 1 · Everyday Experience: Learning a Practical Skill',
    prompt:
      'Describe a practical skill you learned outside of a traditional classroom (such as cooking, coding, photography, or cycling). Explain how you practiced it and why it has been useful to you.',
    prepSeconds: 30,
    speakSeconds: 45,
    sampleAnswer:
      'One practical skill I learned outside of school is touch typing. When I started university, I realized that writing reports took too long when I looked down at the keyboard. So I practiced for fifteen minutes every evening using free online drills that tracked my accuracy. At first it felt awkward and slow, because I kept hitting the wrong keys. However, after about three weeks, my speed doubled and I made far fewer spelling mistakes. Today, touch typing is extremely useful for my academic essays and timed English tests, because I can focus directly on my ideas instead of searching for letters.',
    turkishHint:
      'Part 1 (30sn hazırlık, 45sn konuşma): Tek bir beceri seçin, nasıl öğrendiğinizi ve size nasıl fayda sağladığını 2–3 net cümleyle anlatın.',
  },
  {
    id: 's-p1-2',
    part: 1,
    cefr: 'B1',
    title: 'Part 1 · Personal Preference: Productive Study Environment',
    prompt:
      'Where do you prefer to study or prepare for important exams—in a quiet library, a lively café, or at home? Describe your preferred place and explain two reasons it helps you concentrate.',
    prepSeconds: 30,
    speakSeconds: 45,
    sampleAnswer:
      'I strongly prefer preparing for important exams in a quiet university library rather than at home or in a café. First, a library removes household distractions such as television or chores, and seeing other students focused around me creates natural motivation. Second, libraries provide reliable lighting, comfortable desks, and easy access to reference books when I need to verify a concept. Because the atmosphere is calm and structured, I can study for two hours without checking my phone.',
    turkishHint:
      'Part 1 (30sn hazırlık, 45sn konuşma): Tercih ettiğiniz ortamı seçin ("I prefer...") ve dikkatinizi toplamanıza yardımcı olan iki neden söyleyin.',
  },
  {
    id: 's-p2-1',
    part: 2,
    cefr: 'B2',
    title: 'Part 2 · Two-Sided Opinion: Public Transit vs. Road Expansion',
    prompt:
      'To reduce city traffic congestion, some planners argue that governments should invest primarily in expanding public buses and rail lines. Others believe widening highways and building more parking garages is more effective. Which approach do you support, and why?',
    prepSeconds: 45,
    speakSeconds: 60,
    sampleAnswer:
      'In my opinion, investing primarily in reliable public buses and rail lines is a much more effective long-term solution to urban traffic congestion. First, widening highways often leads to induced demand, meaning more space simply encourages more people to drive alone, so traffic slows down again within a few years. By contrast, a single metro train or dedicated bus lane can move hundreds of commuters in the space of a few cars. Second, expanding transit lowers air pollution and makes cities more affordable for students and workers who cannot maintain a private vehicle. While highways remain necessary for freight delivery between cities, prioritizing fast, punctual public transit solves congestion at its root.',
    turkishHint:
      'Part 2 (45sn hazırlık, 60sn konuşma): Tarafınızı ilk cümlede net belirtin ("In my view..."), "First..." ve "Second..." diyerek 2 güçlü gerekçe sunun ve kısa bir kapanış yapın.',
  },
  {
    id: 's-p2-2',
    part: 2,
    cefr: 'B2',
    title: 'Part 2 · Two-Sided Opinion: Remote Collaboration vs. In-Person Offices',
    prompt:
      'Some companies require employees to work together in a physical office every day to strengthen teamwork, while others let staff work remotely most of the week. Which policy works better for modern teams, and why?',
    prepSeconds: 45,
    speakSeconds: 60,
    sampleAnswer:
      'I believe allowing staff to work remotely for most of the week—while meeting in person occasionally—works far better for modern teams. First, remote work eliminates exhausting daily commutes, giving employees more energy and uninterrupted quiet hours for analytical tasks. For instance, writing code or financial reports is much faster without constant desk interruptions. Second, flexible remote policies let companies recruit skilled specialists from different cities instead of limiting hiring to one neighborhood. Although occasional in-person workshops are valuable for brainstorming and mentoring new hires, a flexible remote-first model delivers higher focus and better work-life balance.',
    turkishHint:
      'Part 2 (45sn hazırlık, 60sn konuşma): Görüşünüzü netleştirin, odaklanma/verimlilik ve ekip koordinasyonu üzerinden iki dengeli gerekçe sunun.',
  },
  ...EXTRA_SPEAKING_PROMPTS,
];

export const INITIAL_STUDY_STATE: UserStudyState = {
  targetScore: 3.8,
  turkishSupport: false,
  skillScores: {
    grammar: 3.1,
    vocabulary: 3.4,
    listening: 3.2,
    reading: 3.5,
    writing: 3.0,
    speaking: 2.9,
  },
  attempts: [
    {
      id: 'seed-a1',
      timestamp: '2026-11-24T09:15:00Z',
      skill: 'grammar',
      topic: 'Conditionals',
      cefr: 'B1',
      correct: false,
      score: 2.7,
    },
    {
      id: 'seed-a2',
      timestamp: '2026-11-25T14:20:00Z',
      skill: 'vocabulary',
      topic: 'Contextual Synonyms',
      cefr: 'B2',
      correct: true,
      score: 3.7,
    },
    {
      id: 'seed-a3',
      timestamp: '2026-11-26T18:10:00Z',
      skill: 'reading',
      topic: 'Education & Public Spaces',
      cefr: 'B1',
      correct: true,
      score: 3.6,
    },
    {
      id: 'seed-a4',
      timestamp: '2026-11-27T11:30:00Z',
      skill: 'listening',
      topic: 'Academic Mini-Lecture',
      cefr: 'B2',
      correct: false,
      score: 2.9,
    },
  ],
  speakingHistory: [],
  writingHistory: [],
  mockHistory: [
    {
      id: 'seed-m1',
      timestamp: '2026-11-23T15:00:00Z',
      mode: 'core',
      overallScore: 3.0,
      cefrLevel: 'B1 Intermediate',
      durationSeconds: 1420,
      sectionScores: {
        grammar: 2.9,
        vocabulary: 3.1,
        listening: 3.0,
        reading: 3.2,
      },
      correctCount: 15,
      totalObjectiveCount: 24,
    },
    {
      id: 'seed-m2',
      timestamp: '2026-11-27T17:30:00Z',
      mode: 'plus',
      overallScore: 3.2,
      cefrLevel: 'B1 Intermediate',
      durationSeconds: 2680,
      sectionScores: {
        grammar: 3.1,
        vocabulary: 3.4,
        listening: 3.2,
        reading: 3.5,
        writing: 3.0,
        speaking: 2.9,
      },
      correctCount: 17,
      totalObjectiveCount: 24,
    },
  ],
  latestInsights: null,
  seenIds: {},
};
