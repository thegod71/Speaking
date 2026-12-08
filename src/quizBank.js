// Built-in 72-question fallback bank across all 6 required categories (12 per category).
// Used automatically if Gemini quiz generation fails or is unavailable.

const QUIZ_CATEGORIES = [
  "spelling",
  "subject-verb agreement",
  "prepositions",
  "tenses",
  "articles",
  "question word order"
];

const FALLBACK_BANK = [
  // 1. SPELLING (12)
  {
    id: "sp-1",
    category: "spelling",
    question: "Choose the correctly spelled sentence:",
    options: [
      "I need to recieve the agenda before the talk.",
      "I need to receive the agenda before the talk.",
      "I need to recive the agenda before the talk.",
      "I need to receeve the agenda before the talk."
    ],
    correctIndex: 1,
    explanation: "'Receive' follows the 'i before e, except after c' rule."
  },
  {
    id: "sp-2",
    category: "spelling",
    question: "Which spelling is correct for a formal speech?",
    options: [
      "It is definitely worth practicing aloud.",
      "It is definately worth practicing aloud.",
      "It is definitly worth practicing aloud.",
      "It is definetely worth practicing aloud."
    ],
    correctIndex: 0,
    explanation: "'Definitely' comes from 'finite', so it uses '-ite-' rather than '-ate-'."
  },
  {
    id: "sp-3",
    category: "spelling",
    question: "Select the correctly spelled word to complete the sentence: 'Keep your notes in a ___ folder.'",
    options: ["seperate", "seprate", "separate", "seperete"],
    correctIndex: 2,
    explanation: "'Separate' has 'par' in the middle, not 'per'."
  },
  {
    id: "sp-4",
    category: "spelling",
    question: "Choose the correct spelling:",
    options: ["accomodate", "accommodate", "acommodate", "acomodate"],
    correctIndex: 1,
    explanation: "'Accommodate' has two c's and two m's."
  },
  {
    id: "sp-5",
    category: "spelling",
    question: "Complete the sentence: 'The speaker made an ___ reference to a classic study.'",
    options: ["occassionally", "occasional", "ocassional", "occassional"],
    correctIndex: 1,
    explanation: "'Occasional' has two c's and only one s."
  },
  {
    id: "sp-6",
    category: "spelling",
    question: "Which option spells the underlined concept correctly?",
    options: [
      "Good posture projects strong confidense.",
      "Good posture projects strong confidance.",
      "Good posture projects strong confidence.",
      "Good posture projects strong confedence."
    ],
    correctIndex: 2,
    explanation: "'Confidence' ends with '-ence', matching 'confident'."
  },
  {
    id: "sp-7",
    category: "spelling",
    question: "Choose the correctly spelled sentence:",
    options: [
      "Prepare your slides until tomorrow's deadline.",
      "Prepare your slides untill tomorrow's deadline.",
      "Prepare your slides untll tomorrow's deadline.",
      "Prepare your slides untilll tomorrow's deadline."
    ],
    correctIndex: 0,
    explanation: "'Until' is spelled with a single 'l' at the end."
  },
  {
    id: "sp-8",
    category: "spelling",
    question: "Pick the correctly spelled word: 'A brief pause is ___ for clarity.'",
    options: ["necesary", "neccessary", "necessary", "nessessary"],
    correctIndex: 2,
    explanation: "'Necessary' has one 'c' and two 's's (like a shirt with one collar and two sleeves)."
  },
  {
    id: "sp-9",
    category: "spelling",
    question: "Which word is spelled correctly?",
    options: ["embarass", "embarrass", "embarras", "embbarrass"],
    correctIndex: 1,
    explanation: "'Embarrass' has double 'r' and double 's'."
  },
  {
    id: "sp-10",
    category: "spelling",
    question: "Select the correct spelling: 'The ___ agreed with the keynote speaker.'",
    options: ["goverment", "governmant", "government", "govenment"],
    correctIndex: 2,
    explanation: "'Government' keeps the silent 'n' from 'govern' before '-ment'."
  },
  {
    id: "sp-11",
    category: "spelling",
    question: "Choose the correctly spelled sentence:",
    options: [
      "Her pronunciation improved dramatically.",
      "Her pronounciation improved dramatically.",
      "Her pronunciaton improved dramatically.",
      "Her pronounciaton improved dramatically."
    ],
    correctIndex: 0,
    explanation: "The verb is 'pronounce', but the noun is 'pronunciation' (no 'o' after 'n')."
  },
  {
    id: "sp-12",
    category: "spelling",
    question: "Pick the correct spelling: 'Practice is ___ to fluency.'",
    options: ["indespensable", "indispensible", "indispensable", "indispencable"],
    correctIndex: 2,
    explanation: "'Indispensable' ends with '-able', not '-ible'."
  },

  // 2. SUBJECT-VERB AGREEMENT (12)
  {
    id: "sv-1",
    category: "subject-verb agreement",
    question: "Choose the grammatically correct sentence:",
    options: [
      "The list of topics are on the table.",
      "The list of topics is on the table.",
      "The list of topics were on the table.",
      "The list of topics have been on the table."
    ],
    correctIndex: 1,
    explanation: "The singular subject is 'list', not 'topics', so it takes the singular verb 'is'."
  },
  {
    id: "sv-2",
    category: "subject-verb agreement",
    question: "Complete the sentence: 'Everyone in the audience ___ ready to listen.'",
    options: ["are", "were", "is", "have been"],
    correctIndex: 2,
    explanation: "Indefinite pronouns like 'everyone' are always singular and take 'is'."
  },
  {
    id: "sv-3",
    category: "subject-verb agreement",
    question: "Select the correct option: 'Neither the speaker nor the organizers ___ nervous.'",
    options: ["is", "was", "are", "has been"],
    correctIndex: 2,
    explanation: "With 'neither...nor', the verb agrees with the closer noun ('organizers' -> plural 'are')."
  },
  {
    id: "sv-4",
    category: "subject-verb agreement",
    question: "Which sentence is correct?",
    options: [
      "Each of the five steps matter for a great talk.",
      "Each of the five steps matters for a great talk.",
      "Each of the five steps are important for a great talk.",
      "Each of the five steps were helpful."
    ],
    correctIndex: 1,
    explanation: "'Each' is singular, so the verb must take '-s' ('matters')."
  },
  {
    id: "sv-5",
    category: "subject-verb agreement",
    question: "Choose the right verb: 'The number of daily learners ___ growing fast.'",
    options: ["are", "were", "is", "have"],
    correctIndex: 2,
    explanation: "'The number of...' takes a singular verb ('is'), whereas 'A number of...' takes plural."
  },
  {
    id: "sv-6",
    category: "subject-verb agreement",
    question: "Complete the sentence: 'A strong opening and a clear ending ___ a talk memorable.'",
    options: ["makes", "make", "is making", "was making"],
    correctIndex: 1,
    explanation: "Two singular subjects joined by 'and' form a plural subject, taking 'make'."
  },
  {
    id: "sv-7",
    category: "subject-verb agreement",
    question: "Select the correct sentence:",
    options: [
      "There is several examples in her speech.",
      "There was several examples in her speech.",
      "There are several examples in her speech.",
      "There has been several examples in her speech."
    ],
    correctIndex: 2,
    explanation: "After 'there', the verb agrees with the real subject ('several examples' -> 'are')."
  },
  {
    id: "sv-8",
    category: "subject-verb agreement",
    question: "Choose the correct verb: 'The coach, along with two assistants, ___ reviewing the video.'",
    options: ["are", "were", "is", "have been"],
    correctIndex: 2,
    explanation: "Phrases like 'along with...' do not change the singular subject ('The coach')."
  },
  {
    id: "sv-9",
    category: "subject-verb agreement",
    question: "Complete the sentence: 'Ten minutes ___ plenty of time to warm up.'",
    options: ["are", "is", "were", "have been"],
    correctIndex: 1,
    explanation: "Periods of time treated as a single unit take a singular verb ('is')."
  },
  {
    id: "sv-10",
    category: "subject-verb agreement",
    question: "Which sentence uses correct agreement?",
    options: [
      "The data from three studies shows a clear trend.",
      "The coach don't allow rushed endings.",
      "One of my favorite topics are Stoicism.",
      "Mathematics are essential for compound interest."
    ],
    correctIndex: 0,
    explanation: "'Data' (used as a mass noun) takes 'shows'; the others mismatch singular/plural subjects."
  },
  {
    id: "sv-11",
    category: "subject-verb agreement",
    question: "Select the right form: 'A number of speakers ___ using stories today.'",
    options: ["is", "was", "are", "has"],
    correctIndex: 2,
    explanation: "'A number of' means 'several' and takes a plural verb ('are')."
  },
  {
    id: "sv-12",
    category: "subject-verb agreement",
    question: "Choose the correct sentence:",
    options: [
      "Nobody among the students know the answer.",
      "Nobody among the students knows the answer.",
      "Nobody among the students are knowing the answer.",
      "Nobody among the students were sure."
    ],
    correctIndex: 1,
    explanation: "'Nobody' is singular and requires the singular verb 'knows'."
  },

  // 3. PREPOSITIONS (12)
  {
    id: "pr-1",
    category: "prepositions",
    question: "Choose the natural preposition: 'Let's discuss ___ the decoy effect today.'",
    options: [
      "Let's discuss about the decoy effect today.",
      "Let's discuss on the decoy effect today.",
      "Let's discuss the decoy effect today.",
      "Let's discuss over the decoy effect today."
    ],
    correctIndex: 2,
    explanation: "'Discuss' is transitive and takes a direct object with no 'about'."
  },
  {
    id: "pr-2",
    category: "prepositions",
    question: "Complete the sentence: 'She is very good ___ keeping eye contact.'",
    options: ["in", "at", "on", "for"],
    correctIndex: 1,
    explanation: "Use 'good at' for skills and abilities, not 'good in'."
  },
  {
    id: "pr-3",
    category: "prepositions",
    question: "Pick the right preposition: 'The talk starts ___ Monday ___ 9:00 AM.'",
    options: ["in / at", "on / at", "at / on", "on / in"],
    correctIndex: 1,
    explanation: "Use 'on' for days of the week and 'at' for exact clock times."
  },
  {
    id: "pr-4",
    category: "prepositions",
    question: "Choose the correct phrase: 'This example depends ___ your audience.'",
    options: ["of", "from", "on", "with"],
    correctIndex: 2,
    explanation: "'Depend' always pairs with 'on' (or 'upon'), never 'of' or 'from'."
  },
  {
    id: "pr-5",
    category: "prepositions",
    question: "Select the correct sentence:",
    options: [
      "I am interested on behavioral psychology.",
      "I am interested at behavioral psychology.",
      "I am interested in behavioral psychology.",
      "I am interested for behavioral psychology."
    ],
    correctIndex: 2,
    explanation: "'Interested' pairs with the preposition 'in'."
  },
  {
    id: "pr-6",
    category: "prepositions",
    question: "Complete the sentence: 'Please pay attention ___ your speaking pace.'",
    options: ["at", "on", "for", "to"],
    correctIndex: 3,
    explanation: "The fixed collocation is 'pay attention to'."
  },
  {
    id: "pr-7",
    category: "prepositions",
    question: "Which sentence is correct?",
    options: [
      "According to me, the hook is strong.",
      "In my opinion, the hook is strong.",
      "According with my view, the hook is strong.",
      "By my opinion, the hook is strong."
    ],
    correctIndex: 1,
    explanation: "Use 'In my opinion', not 'According to me' ('according to' cites external sources)."
  },
  {
    id: "pr-8",
    category: "prepositions",
    question: "Complete the sentence: 'He explained the concept ___ the group clearly.'",
    options: ["the group", "to the group", "for the group to", "at the group"],
    correctIndex: 1,
    explanation: "Use 'explain [something] to [someone]', not 'explain [someone] [something]'."
  },
  {
    id: "pr-9",
    category: "prepositions",
    question: "Pick the right preposition: 'I have been practicing English ___ two years.'",
    options: ["since", "during", "for", "from"],
    correctIndex: 2,
    explanation: "Use 'for' with a duration ('two years') and 'since' with a starting point."
  },
  {
    id: "pr-10",
    category: "prepositions",
    question: "Choose the correct sentence:",
    options: [
      "Look at the camera while you speak.",
      "Look the camera while you speak.",
      "Look on the camera while you speak.",
      "Look to the camera while you speak."
    ],
    correctIndex: 0,
    explanation: "Use 'look at' when directing your gaze toward an object."
  },
  {
    id: "pr-11",
    category: "prepositions",
    question: "Complete the sentence: 'We arrived ___ the studio ten minutes early.'",
    options: ["to", "at", "into", "on"],
    correctIndex: 1,
    explanation: "Use 'arrive at' for buildings/places and 'arrive in' for cities/countries (never 'arrive to')."
  },
  {
    id: "pr-12",
    category: "prepositions",
    question: "Select the correct option: 'Different ___ my last talk, today's pacing felt natural.'",
    options: ["than", "with", "from", "against"],
    correctIndex: 2,
    explanation: "'Different from' is the standard formal pairing in international English."
  },

  // 4. TENSES (12)
  {
    id: "tn-1",
    category: "tenses",
    question: "Choose the correct tense: 'I ___ my speech three times yesterday.'",
    options: ["have practiced", "practiced", "was practice", "practice"],
    correctIndex: 1,
    explanation: "Finished past time markers like 'yesterday' require the simple past ('practiced')."
  },
  {
    id: "tn-2",
    category: "tenses",
    question: "Complete the sentence: 'She ___ English since 2022.'",
    options: [
      "is studying",
      "studied",
      "has been studying",
      "studies"
    ],
    correctIndex: 2,
    explanation: "Actions that started in the past and continue now ('since 2022') use present perfect continuous."
  },
  {
    id: "tn-3",
    category: "tenses",
    question: "Pick the correct sentence:",
    options: [
      "Before I recorded the video, I had written an outline.",
      "Before I recorded the video, I have written an outline.",
      "Before I recorded the video, I write an outline.",
      "Before I had recorded the video, I wrote an outline."
    ],
    correctIndex: 0,
    explanation: "Use past perfect ('had written') for the earlier of two past actions."
  },
  {
    id: "tn-4",
    category: "tenses",
    question: "Choose the natural form: 'I didn't ___ that slide earlier.'",
    options: ["saw", "seen", "see", "seeing"],
    correctIndex: 2,
    explanation: "After 'did / didn't', always use the base verb ('see'), never the past form."
  },
  {
    id: "tn-5",
    category: "tenses",
    question: "Complete the sentence: 'By the time you arrive, I ___ my 5-minute talk.'",
    options: [
      "will finish",
      "will have finished",
      "finished",
      "am finishing"
    ],
    correctIndex: 1,
    explanation: "'By the time' + future reference pairs with future perfect ('will have finished')."
  },
  {
    id: "tn-6",
    category: "tenses",
    question: "Which sentence is grammatically correct?",
    options: [
      "I am knowing this concept very well.",
      "I know this concept very well.",
      "I have knowing this concept very well.",
      "I was know this concept very well."
    ],
    correctIndex: 1,
    explanation: "Stative verbs like 'know' are not normally used in continuous ('-ing') tenses."
  },
  {
    id: "tn-7",
    category: "tenses",
    question: "Complete the sentence: 'If I ___ more time tomorrow, I will polish the ending.'",
    options: ["will have", "have", "had", "am having"],
    correctIndex: 1,
    explanation: "In first conditional 'if' clauses about the future, use simple present ('have'), not 'will'."
  },
  {
    id: "tn-8",
    category: "tenses",
    question: "Select the right verb form: 'While I ___ my notes, the timer went off.'",
    options: ["reviewed", "was reviewing", "have reviewed", "review"],
    correctIndex: 1,
    explanation: "Use past continuous ('was reviewing') for an ongoing action interrupted by a short event."
  },
  {
    id: "tn-9",
    category: "tenses",
    question: "Choose the correct sentence:",
    options: [
      "Have you ever gave a five-minute speech?",
      "Have you ever given a five-minute speech?",
      "Did you ever given a five-minute speech?",
      "Have you ever give a five-minute speech?"
    ],
    correctIndex: 1,
    explanation: "Present perfect uses 'have' + past participle ('given')."
  },
  {
    id: "tn-10",
    category: "tenses",
    question: "Complete the sentence: 'Look! The card ___ right now.'",
    options: ["spins", "is spinning", "spun", "has spun"],
    correctIndex: 1,
    explanation: "Actions happening right at the moment of speaking use present continuous ('is spinning')."
  },
  {
    id: "tn-11",
    category: "tenses",
    question: "Which sentence is correct?",
    options: [
      "She used to speaking too fast.",
      "She used to speak too fast.",
      "She use to speak too fast.",
      "She was used to speak too fast."
    ],
    correctIndex: 1,
    explanation: "'Used to + base verb' expresses a past habit ('used to speak')."
  },
  {
    id: "tn-12",
    category: "tenses",
    question: "Complete the sentence: 'I wish I ___ less filler words during my last talk.'",
    options: ["use", "had used", "will use", "am using"],
    correctIndex: 1,
    explanation: "Regrets about the past after 'I wish' use past perfect ('had used')."
  },

  // 5. ARTICLES (12)
  {
    id: "ar-1",
    category: "articles",
    question: "Choose the correct article: 'He gave ___ honest critique of my pacing.'",
    options: ["a", "an", "the", "no article"],
    correctIndex: 1,
    explanation: "'Honest' starts with a silent 'h' and a vowel sound, so it takes 'an'."
  },
  {
    id: "ar-2",
    category: "articles",
    question: "Complete the sentence: 'She studies at ___ university in Boston.'",
    options: ["a", "an", "the", "no article"],
    correctIndex: 0,
    explanation: "'University' starts with a consonant 'y' sound (/juː/), so it takes 'a'."
  },
  {
    id: "ar-3",
    category: "articles",
    question: "Select the correct sentence:",
    options: [
      "Give me an advice about my opening line.",
      "Give me some advice about my opening line.",
      "Give me a advice about my opening line.",
      "Give me advices about my opening line."
    ],
    correctIndex: 1,
    explanation: "'Advice' is uncountable in English, so use 'some advice' or 'a piece of advice'."
  },
  {
    id: "ar-4",
    category: "articles",
    question: "Choose the right option: '___ Stoicism teaches us to focus on what we control.'",
    options: ["The", "A", "An", "No article"],
    correctIndex: 3,
    explanation: "Abstract philosophies and general concepts do not take 'the' in general statements."
  },
  {
    id: "ar-5",
    category: "articles",
    question: "Complete the sentence: 'I wrote a hook. ___ hook was only ten words long.'",
    options: ["A", "An", "The", "No article"],
    correctIndex: 2,
    explanation: "Use 'the' when referring back to a specific noun already mentioned."
  },
  {
    id: "ar-6",
    category: "articles",
    question: "Which sentence is correct?",
    options: [
      "He is the best speaker in the room.",
      "He is a best speaker in the room.",
      "He is best speaker in room.",
      "He is an best speaker in the room."
    ],
    correctIndex: 0,
    explanation: "Superlatives like 'best' take the definite article 'the'."
  },
  {
    id: "ar-7",
    category: "articles",
    question: "Complete the sentence: 'We only have ___ hour to prepare.'",
    options: ["a", "an", "the", "no article"],
    correctIndex: 1,
    explanation: "'Hour' begins with a silent 'h' and a vowel sound, so it takes 'an'."
  },
  {
    id: "ar-8",
    category: "articles",
    question: "Pick the natural sentence:",
    options: [
      "The public speaking requires daily practice.",
      "A public speaking requires daily practice.",
      "Public speaking requires daily practice.",
      "An public speaking requires daily practice."
    ],
    correctIndex: 2,
    explanation: "General uncountable activities like 'public speaking' take no article."
  },
  {
    id: "ar-9",
    category: "articles",
    question: "Choose the correct option: 'CRISPR is ___ breakthrough in gene editing.'",
    options: ["a", "an", "the", "no article"],
    correctIndex: 0,
    explanation: "Introducing a singular countable noun for the first time takes 'a'."
  },
  {
    id: "ar-10",
    category: "articles",
    question: "Complete the sentence: 'Did you get useful ___ from the video check?'",
    options: ["a feedback", "feedbacks", "feedback", "an feedback"],
    correctIndex: 2,
    explanation: "'Feedback' is uncountable, so it has no plural '-s' and no 'a/an'."
  },
  {
    id: "ar-11",
    category: "articles",
    question: "Select the right sentence:",
    options: [
      "She plays piano before her morning talk.",
      "She plays the piano before her morning talk.",
      "She plays a piano before her morning talk.",
      "She plays an piano before her morning talk."
    ],
    correctIndex: 1,
    explanation: "Musical instruments typically take 'the' after 'play' ('play the piano')."
  },
  {
    id: "ar-12",
    category: "articles",
    question: "Complete the sentence: 'That was ___ useful tip about breathing.'",
    options: ["an", "a", "no article", "the one"],
    correctIndex: 1,
    explanation: "'Useful' starts with a 'y' consonant sound (/juː/), so use 'a useful tip'."
  },

  // 6. QUESTION WORD ORDER (12)
  {
    id: "qw-1",
    category: "question word order",
    question: "Choose the correct question:",
    options: [
      "Where you are going to host the app?",
      "Where are you going to host the app?",
      "Where going you are to host the app?",
      "Where do you going to host the app?"
    ],
    correctIndex: 1,
    explanation: "Direct questions invert the auxiliary verb ('are') before the subject ('you')."
  },
  {
    id: "qw-2",
    category: "question word order",
    question: "Pick the grammatically correct indirect question:",
    options: [
      "Could you tell me what is today's topic?",
      "Could you tell me what today's topic is?",
      "Could you tell me is what today's topic?",
      "Could you tell me what does today's topic be?"
    ],
    correctIndex: 1,
    explanation: "In indirect questions ('Could you tell me...'), use normal statement order ('today's topic is')."
  },
  {
    id: "qw-3",
    category: "question word order",
    question: "Select the right question:",
    options: [
      "How long takes a five-minute speech?",
      "How many words does a five-minute speech take?",
      "How many words takes a five-minute speech?",
      "How many words a five-minute speech does take?"
    ],
    correctIndex: 1,
    explanation: "Simple present questions with an object require 'do/does + subject + base verb'."
  },
  {
    id: "qw-4",
    category: "question word order",
    question: "Choose the correct sentence:",
    options: [
      "Do you know when starts the quiz?",
      "Do you know when does the quiz start?",
      "Do you know when the quiz starts?",
      "Do you know starts when the quiz?"
    ],
    correctIndex: 2,
    explanation: "After 'Do you know', the embedded clause keeps subject-before-verb order ('the quiz starts')."
  },
  {
    id: "qw-5",
    category: "question word order",
    question: "Pick the correct question:",
    options: [
      "Why didn't you pause after your hook?",
      "Why you didn't pause after your hook?",
      "Why didn't pause you after your hook?",
      "Why not you paused after your hook?"
    ],
    correctIndex: 0,
    explanation: "Negative 'why' questions place 'didn't' directly before the subject ('you')."
  },
  {
    id: "qw-6",
    category: "question word order",
    question: "Select the correct option:",
    options: [
      "Who did write that opening line?",
      "Who wrote that opening line?",
      "Who did wrote that opening line?",
      "Who was write that opening line?"
    ],
    correctIndex: 1,
    explanation: "When 'who' is the subject of the question, do not add 'did' ('Who wrote...')."
  },
  {
    id: "qw-7",
    category: "question word order",
    question: "Choose the natural indirect question:",
    options: [
      "I wonder how can I reduce filler words.",
      "I wonder how I can reduce filler words.",
      "I wonder how do I can reduce filler words.",
      "I wonder how reduce I filler words."
    ],
    correctIndex: 1,
    explanation: "Embedded questions after 'I wonder' use subject + modal order ('how I can')."
  },
  {
    id: "qw-8",
    category: "question word order",
    question: "Pick the correct question:",
    options: [
      "What means 'anchoring bias'?",
      "What does 'anchoring bias' mean?",
      "What is mean 'anchoring bias'?",
      "What 'anchoring bias' means?"
    ],
    correctIndex: 1,
    explanation: "Questions asking for the object of 'mean' need 'does + subject + mean'."
  },
  {
    id: "qw-9",
    category: "question word order",
    question: "Select the right question:",
    options: [
      "How long have you been practicing?",
      "How long you have been practicing?",
      "How long been have you practicing?",
      "How long are you been practicing?"
    ],
    correctIndex: 0,
    explanation: "Present perfect continuous questions put 'have' before the subject ('you')."
  },
  {
    id: "qw-10",
    category: "question word order",
    question: "Choose the correct question:",
    options: [
      "Can you explain why did you choose that example?",
      "Can you explain why you chose that example?",
      "Can you explain why chose you that example?",
      "Can you explain did why you choose that example?"
    ],
    correctIndex: 1,
    explanation: "After 'Can you explain why...', keep normal past statement order ('you chose')."
  },
  {
    id: "qw-11",
    category: "question word order",
    question: "Pick the correct question:",
    options: [
      "Which skill did you score highest on?",
      "Which skill you scored highest on?",
      "Which skill did you scored highest on?",
      "On which skill you did score highest?"
    ],
    correctIndex: 0,
    explanation: "Direct past questions use 'did + subject + base verb' ('did you score')."
  },
  {
    id: "qw-12",
    category: "question word order",
    question: "Select the right sentence:",
    options: [
      "Please let me know where can I save my script.",
      "Please let me know where I can save my script.",
      "Please let me know where save I can my script.",
      "Please let me know can I save where my script."
    ],
    correctIndex: 1,
    explanation: "Embedded questions after 'let me know' keep 'subject + modal' ('where I can')."
  }
];

function selectFallbackQuiz(recentQuestionTexts = [], count = 8) {
  const recentSet = new Set(
    recentQuestionTexts.map((q) => String(q || "").trim().toLowerCase())
  );

  // Shuffle helper (Fisher-Yates)
  const shuffle = (arr) => {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  // Prefer unseen questions first, then spread across all 6 categories
  const fresh = FALLBACK_BANK.filter(
    (item) => !recentSet.has(item.question.trim().toLowerCase())
  );
  const pool = fresh.length >= count ? fresh : FALLBACK_BANK;

  const picked = [];
  const usedIds = new Set();

  // Pick at least 1 from each of the 6 categories first
  for (const cat of shuffle(QUIZ_CATEGORIES)) {
    if (picked.length >= count) break;
    const catPool = shuffle(pool.filter((q) => q.category === cat && !usedIds.has(q.id)));
    if (catPool.length > 0) {
      picked.push(catPool[0]);
      usedIds.add(catPool[0].id);
    }
  }

  // Fill remaining slots up to count
  for (const item of shuffle(pool)) {
    if (picked.length >= count) break;
    if (!usedIds.has(item.id)) {
      picked.push(item);
      usedIds.add(item.id);
    }
  }

  return shuffle(picked).map((q) => ({
    id: q.id,
    category: q.category,
    question: q.question,
    options: q.options.slice(),
    correctIndex: q.correctIndex,
    explanation: q.explanation
  }));
}

module.exports = { QUIZ_CATEGORIES, FALLBACK_BANK, selectFallbackQuiz };
