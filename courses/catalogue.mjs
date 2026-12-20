import { languageLessons } from './language-lessons.mjs';

export const areas = [
  { id: 'grammar', name: 'Grammar', description: 'Build sentences, connect ideas, and choose the right verb forms.' },
  { id: 'vocabulary', name: 'Vocabulary', description: 'Learn word families, common combinations, and words for real situations.' },
  { id: 'pronunciation', name: 'Pronunciation', description: 'Practise sounds, stress, rhythm, and intonation.' },
  { id: 'reading', name: 'Reading', description: 'Find the main idea, pick out details, and read between the lines.' },
  { id: 'writing', name: 'Writing', description: 'Organise paragraphs, support your ideas, and write clear emails.' },
];

export const categories = [
  { id: 'fundamentals', area: 'grammar', name: 'Grammar fundamentals', description: 'Identify the parts of a sentence and see what jobs they do.' },
  { id: 'linking-ideas', area: 'grammar', name: 'Linking ideas', description: 'Use clauses and phrases to express contrast and give reasons.' },
  { id: 'verb-tenses', area: 'grammar', name: 'Verb forms and tenses', description: 'See how English combines time and aspect.' },
  { id: 'word-formation', area: 'vocabulary', name: 'Word formation', description: 'Recognise related words and choose the form that fits.' },
  { id: 'collocations', area: 'vocabulary', name: 'Collocations', description: 'Learn which words commonly go together.' },
  { id: 'phrasal-verbs', area: 'vocabulary', name: 'Phrasal verbs', description: 'Work out the meaning and word order of common combinations.' },
  { id: 'register', area: 'vocabulary', name: 'Register', description: 'Choose expressions that suit the situation and audience.' },
  { id: 'topic-vocabulary', area: 'vocabulary', name: 'Topic vocabulary', description: 'Build useful vocabulary for work and everyday life.' },
  { id: 'sounds', area: 'pronunciation', name: 'Sounds', description: 'Practise sound differences that change the meaning of a word.' },
  { id: 'word-stress', area: 'pronunciation', name: 'Word stress', description: 'Find the strongest syllable in a word.' },
  { id: 'sentence-stress', area: 'pronunciation', name: 'Sentence stress', description: 'Highlight the words that carry the message.' },
  { id: 'connected-speech', area: 'pronunciation', name: 'Connected speech', description: 'Recognise how words sound when we say them together.' },
  { id: 'intonation', area: 'pronunciation', name: 'Intonation', description: 'Use changes in pitch to signal your intention.' },
  { id: 'main-ideas', area: 'reading', name: 'Main ideas', description: 'Identify what a whole text or paragraph is about.' },
  { id: 'details', area: 'reading', name: 'Reading for detail', description: 'Find specific information and check the conditions around it.' },
  { id: 'inference', area: 'reading', name: 'Inference', description: 'Use clues in a text to work out what the writer implies.' },
  { id: 'paragraphs', area: 'writing', name: 'Paragraphs', description: 'Build a paragraph around a clear main idea.' },
  { id: 'cohesion', area: 'writing', name: 'Cohesion and academic writing', description: 'Connect a claim, evidence, and explanation.' },
  { id: 'professional-writing', area: 'writing', name: 'Professional writing', description: 'Write clear, considerate messages at work.' },
];

export const lessons = [
  {
    id: 'clauses-and-noun-phrases',
    category: 'fundamentals',
    title: 'Clauses and noun phrases',
    summary: 'Recognise clauses, identify noun phrases, and count the clauses in a sentence.',
    sections: [
      {
        title: 'What makes a clause?',
        explanation: 'A clause is built around a verb. In the examples here, start by finding the subject and asking what the sentence says about it.',
        examples: [
          ['The old house collapsed.', 'The old house is the subject. Collapsed is the verb. Together they form a clause.'],
          ['The room was cold.', 'The room is the subject. Was is the verb.'],
        ],
      },
      {
        title: 'What makes a noun phrase?',
        explanation: 'A noun phrase is built around a noun. It names a person, place, thing, or idea. A noun phrase can be part of a clause.',
        examples: [
          ['the old house', 'The main noun is house. The words the and old help identify or describe it.'],
          ['The old house collapsed.', 'The old house is a noun phrase. The entire sentence is a clause.'],
        ],
      },
      {
        title: 'Count the clauses',
        explanation: 'Look for each subject and the verb or group of verbs that goes with it. Several words can work together as one verb group.',
        examples: [
          ['Maya opened the window, and the dog barked.', 'There are two clauses. Maya goes with opened, and the dog goes with barked.'],
          ['She has been studying.', 'She goes with the whole verb group has been studying. There is one clause.'],
        ],
      },
    ],
    questions: [
      {
        prompt: 'What is “the old house”?',
        choices: ['A noun phrase', 'A clause'], answer: 0,
        feedback: 'House is the noun at the centre. The phrase has no verb of its own.',
      },
      {
        prompt: 'What is “the old house collapsed”?',
        choices: ['A noun phrase', 'A clause'], answer: 1,
        feedback: 'The old house is the subject and collapsed is the verb. Together they form a clause.',
      },
      {
        prompt: 'How many clauses are in “The rain stopped, and the children went outside”?',
        accepted: ['2', 'two'],
        feedback: 'The rain stopped is one clause. The children went outside is another.',
      },
      {
        prompt: 'How many clauses are in “She has been studying all day”?',
        accepted: ['1', 'one'],
        feedback: 'There is one subject, she, with one verb phrase, has been studying.',
      },
    ],
    links: [
      ['practise', 'types-of-clauses', 'Learn which clauses can stand on their own.'],
      ['practise', 'although-vs-despite', 'Use the distinction to express contrast.'],
      ['practise', 'because-vs-because-of', 'Use the distinction to give a reason.'],
      ['related', 'subjects-verbs-objects', 'See what jobs noun phrases do inside a clause.'],
    ],
  },
  {
    id: 'types-of-clauses',
    category: 'fundamentals',
    title: 'Types of clauses',
    summary: 'Tell independent and dependent clauses apart and see how they work together.',
    sections: [
      {
        title: 'Independent clauses can stand on their own',
        explanation: 'An independent clause can be a sentence by itself. It can also be part of a longer sentence.',
        examples: [
          ['We stayed inside.', 'This is a complete sentence by itself.'],
          ['The rain stopped, and we went outside.', 'The rain stopped and we went outside can each be a sentence on its own. Both clauses are independent.'],
        ],
      },
      {
        title: 'Dependent clauses need another clause',
        explanation: 'A dependent clause can have a subject and a verb. Words such as because, although, and when can make it depend on another clause to complete the sentence.',
        examples: [
          ['because it was raining', 'It is the subject and was raining is the verb group. Because makes us expect to hear what happened as a result.'],
          ['We stayed inside because it was raining.', 'We stayed inside is independent. Because it was raining is dependent and gives the reason.'],
        ],
      },
    ],
    questions: [
      {
        prompt: 'What kind of clause is “The bus arrived”?',
        choices: ['Independent', 'Dependent'], answer: 0,
        feedback: 'The bus arrived can be a sentence by itself.',
      },
      {
        prompt: 'What kind of clause is “when the bus arrived”?',
        choices: ['Independent', 'Dependent'], answer: 1,
        feedback: 'When the bus arrived tells us when something happened. Add a clause that tells us what happened.',
      },
      {
        prompt: 'Which part is dependent in “Although I was tired, I finished the book”?',
        choices: ['Although I was tired', 'I finished the book'], answer: 0,
        feedback: 'Although I was tired depends on I finished the book to complete the sentence.',
      },
    ],
    links: [
      ['first', 'clauses-and-noun-phrases', 'Review how to spot a clause.'],
      ['practise', 'because-vs-because-of', 'Practise giving a reason.'],
      ['practise', 'although-vs-despite', 'Practise expressing contrast.'],
    ],
  },
  {
    id: 'subjects-verbs-objects',
    category: 'fundamentals',
    title: 'Subjects, verbs and objects',
    summary: 'Find the subject, verb, and object, and recognise when a clause has no object.',
    sections: [
      {
        title: 'Identify the grammatical jobs',
        explanation: 'The subject normally comes before the verb in a statement. In the present simple it controls forms such as work or works. A direct object follows a transitive verb and refers to what the action is directed at or concerns.',
        examples: [
          ['The dog chased the cat.', 'The dog is the subject, chased is the verb, and the cat is the direct object.'],
          ['My neighbour works from home.', 'My neighbour is the subject and works is the verb. From home tells us where. There is no direct object.'],
        ],
      },
      {
        title: 'A complement describes or identifies',
        explanation: 'After a linking verb such as be, seem, or become, a subject complement tells you more about the subject. It can be an adjective or a noun phrase.',
        examples: [
          ['She seems tired.', 'Tired describes the subject she, so it is a subject complement.'],
          ['Jordan became a teacher.', 'A teacher identifies Jordan’s new role. It is a subject complement.'],
        ],
      },
    ],
    questions: [
      {
        prompt: 'Which part is the direct object in “The dog chased the cat”?',
        choices: ['The dog', 'chased', 'the cat'], answer: 2,
        feedback: 'The cat is what the dog chased. The dog is the subject and chased is the verb.',
      },
      {
        prompt: 'What job does “tired” do in “She seems tired”?',
        choices: ['Subject complement', 'Direct object', 'Subject'], answer: 0,
        feedback: 'Tired describes she after the linking verb seems. It is a subject complement.',
      },
      {
        prompt: 'Which sentence has a direct object?',
        choices: ['The bus arrived.', 'The driver opened the door.', 'The driver looked tired.'], answer: 1,
        feedback: 'The door is the direct object of opened. Arrived has no object here, and tired describes the driver.',
      },
    ],
    links: [
      ['first', 'clauses-and-noun-phrases', 'Review how a clause is put together.'],
      ['practise', 'active-and-passive-voice', 'See how the subject and object change in a passive sentence.'],
      ['related', 'operators', 'See how a helping verb moves before the subject in a question.'],
    ],
  },
  {
    id: 'active-and-passive-voice',
    category: 'fundamentals',
    title: 'Active and passive voice',
    summary: 'Distinguish the subject from the agent and patient when the same event is described in two ways.',
    sections: [
      {
        title: 'Grammar roles and meaning roles',
        explanation: 'Subject and object are grammatical jobs. In an action, the agent is the one carrying it out and the patient is the one affected. Voice changes how those meaning roles are expressed in the sentence.',
        examples: [
          ['The chef cooked the meal.', 'Active voice. The chef is the subject and agent. The meal is the object and patient.'],
          ['The meal was cooked by the chef.', 'Passive voice. The meal is now the subject and is still the patient. The chef remains the agent.'],
        ],
      },
      {
        title: 'Build a passive',
        explanation: 'A common passive pattern is a form of be followed by a past participle. Put the affected person or thing in the subject position. Add a by-phrase when the agent is useful to mention.',
        examples: [
          ['Someone repaired the window yesterday.', 'The window was repaired yesterday. The action matters here, so the agent can be left out.'],
          ['They are repairing the window.', 'The window is being repaired. Is being keeps the action in progress.'],
        ],
      },
    ],
    questions: [
      {
        prompt: 'What is the subject in “The meal was cooked by the chef”?',
        choices: ['The meal', 'The chef', 'Cooked'], answer: 0,
        feedback: 'The meal is the grammatical subject. The chef is the agent in the by-phrase.',
      },
      {
        prompt: 'Which version keeps the meaning of “They are repairing the window”?',
        choices: ['The window was repaired.', 'The window is being repaired.', 'The window has been repaired.'], answer: 1,
        feedback: 'Is being repaired is a present continuous passive. The other choices change how the event is presented in time.',
      },
      {
        prompt: 'Who is the agent in “The window was repaired yesterday”?',
        choices: ['The window', 'Yesterday', 'The sentence leaves the agent unspecified.'], answer: 2,
        feedback: 'The window is the patient. The sentence gives no information about who repaired it.',
      },
    ],
    links: [
      ['first', 'subjects-verbs-objects', 'Identify the grammatical jobs before changing the voice.'],
      ['related', 'the-twelve-form-tense-model', 'See the time and aspect patterns a passive can preserve.'],
    ],
  },
  {
    id: 'operators',
    category: 'fundamentals',
    title: 'What is an operator?',
    summary: 'Find the auxiliary that forms questions, negatives, and short responses.',
    sections: [
      {
        title: 'Find the first auxiliary',
        explanation: 'The operator is the finite auxiliary or modal that does the grammatical work in these patterns. In a question it can move before the subject. In a negative it carries not. When a verb phrase has several auxiliaries, the first one is the operator.',
        examples: [
          ['She has been working.', 'Has is the operator. Ask Has she been working? or say She has not been working.'],
          ['They can swim.', 'Can is the operator. Ask Can they swim? or say They cannot swim.'],
        ],
      },
      {
        title: 'Use do when the sentence needs it',
        explanation: 'A simple present or past statement with an ordinary main verb can have no overt auxiliary. Add do, does, or did for most questions and negatives in these forms. Put the tense or agreement on that auxiliary and use the base form of the main verb.',
        examples: [
          ['I like cats.', 'Ask Do I like cats? or say I do not like cats. Do is supplied when needed.'],
          ['She liked cats.', 'Ask Did she like cats? The past tense is already carried by did.'],
          ['She is ready.', 'Ask Is she ready? Be can do this job on its own.'],
        ],
      },
    ],
    questions: [
      {
        prompt: 'Which operator do we add to turn “I like cats” into a question?',
        choices: ['Do', 'Am', 'Have'], answer: 0,
        feedback: 'Do I like cats? The affirmative has no overt auxiliary, so we supply do.',
      },
      {
        prompt: 'Which word is the operator in “She has been working”?',
        choices: ['has', 'been', 'working'], answer: 0,
        feedback: 'Has is the first auxiliary. It moves before the subject in Has she been working?',
      },
      {
        prompt: 'Which question matches “She liked cats”?',
        choices: ['Did she liked cats?', 'Did she like cats?', 'Does she liked cats?'], answer: 1,
        feedback: 'Did carries the past tense. The main verb takes its base form, like.',
      },
    ],
    links: [
      ['first', 'subjects-verbs-objects', 'Find the subject and verb before rearranging them.'],
      ['practise', 'short-answers-and-question-tags', 'Reuse the operator in a short answer or a tag.'],
      ['related', 'the-twelve-form-tense-model', 'See how auxiliary verbs help build tense forms.'],
    ],
  },
  {
    id: 'short-answers-and-question-tags',
    category: 'fundamentals',
    title: 'Short answers and question tags',
    summary: 'Use the operator to answer naturally, check information, and avoid repeating a whole clause.',
    sections: [
      {
        title: 'Reply with the subject and operator',
        explanation: 'In a short yes or no answer, keep the subject pronoun and the auxiliary or modal from the question. Change the pronoun to suit who is speaking. This lets you leave the rest of the verb phrase understood.',
        examples: [
          ['Do you like cats? Yes, I do.', 'I replaces you because the speaker is answering about themselves. Do stands in for like cats.'],
          ['Has Maya called? No, she hasn’t.', 'Keep has and use the negative contraction hasn’t.'],
        ],
      },
      {
        title: 'Add a question tag',
        explanation: 'A common tag has the opposite polarity to the statement: a positive statement takes a negative tag and a negative statement takes a positive tag. Use the same operator and a pronoun for the subject.',
        examples: [
          ['You like cats, don’t you?', 'Use do because there is no explicit auxiliary in the simple present statement.'],
          ['They haven’t finished, have they?', 'The statement is negative, so the tag uses positive have.'],
        ],
      },
    ],
    questions: [
      {
        prompt: 'Which short answer fits “Do you like cats?”',
        choices: ['Yes, I do.', 'Yes, I am.', 'Yes, I have.'], answer: 0,
        feedback: 'The question uses do. The reply keeps do and changes you to I.',
      },
      {
        prompt: 'Complete the tag in “Maya hasn’t called, ___?”',
        choices: ['hasn’t she', 'does she', 'has she'], answer: 2,
        feedback: 'Hasn’t is negative, so the tag uses positive has. She refers to Maya.',
      },
      {
        prompt: 'Write a negative short answer to “Can you swim?”',
        accepted: ['No, I can’t.', 'No, I cannot.', 'No I can not'],
        feedback: 'No, I can’t. Keep the modal can, make it negative, and answer about yourself with I.',
      },
    ],
    links: [
      ['first', 'operators', 'Review how to identify or supply the operator.'],
    ],
  },
  {
    id: 'although-vs-despite',
    category: 'linking-ideas',
    title: 'Although vs despite',
    summary: 'Express contrast and choose the pattern that fits what follows.',
    sections: [
      {
        title: 'Use although before a clause',
        explanation: 'Although introduces a contrast. In its usual full form, it is followed by a clause with a subject and a verb.',
        examples: [['Although it was raining, we went out.', 'It is the subject and was raining is the verb phrase.']],
      },
      {
        title: 'Use despite before a noun phrase or an -ing form',
        explanation: 'Despite is a preposition. It can take a noun phrase or an -ing form. To keep a full finite clause, use despite the fact that and then the clause.',
        examples: [
          ['Despite the rain, we went out.', 'The rain is a noun phrase.'],
          ['Despite feeling tired, Maya finished the work.', 'Feeling tired is an -ing form. Maya is the understood subject.'],
          ['Despite the fact that it was raining, we went out.', 'The phrase the fact provides a place for the following that-clause.'],
        ],
      },
    ],
    questions: [
      {
        prompt: 'Complete “___ the rain, we went out.”',
        choices: ['Although', 'Despite'], answer: 1,
        feedback: 'The rain is a noun phrase, so despite fits.',
      },
      {
        prompt: 'Complete “___ it was raining, we went out.”',
        choices: ['Although', 'Despite'], answer: 0,
        feedback: 'It was raining is a finite clause, so although fits.',
      },
      {
        prompt: 'Which rewrite keeps the meaning of “Although she was tired, she kept working”?',
        choices: ['Despite she was tired, she kept working.', 'Despite feeling tired, she kept working.', 'Although her tiredness, she kept working.'], answer: 1,
        feedback: 'Despite can be followed by the -ing form feeling tired. The other choices pair each connector with the wrong structure.',
      },
    ],
    links: [
      ['first', 'clauses-and-noun-phrases', 'Review how to tell the two structures apart.'],
      ['practise', 'because-vs-because-of', 'Apply the same distinction to a different pair of connectors.'],
    ],
  },
  {
    id: 'because-vs-because-of',
    category: 'linking-ideas',
    title: 'Because vs because of',
    summary: 'Give a reason with a full clause or a noun phrase.',
    sections: [
      {
        title: 'Use because before a clause',
        explanation: 'Because introduces a reason clause. Look for the subject and the verb after it.',
        examples: [['We stayed inside because it was raining.', 'It is the subject and was raining is the verb phrase.']],
      },
      {
        title: 'Use because of before a noun phrase',
        explanation: 'Because of is followed by a noun phrase or an -ing form. Changing from because to because of usually means changing the structure of the reason.',
        examples: [
          ['We stayed inside because of the rain.', 'The rain is a noun phrase.'],
          ['The train was late because a tree fell on the line.', 'A tree fell on the line can become the fallen tree on the line after because of.'],
        ],
      },
    ],
    questions: [
      {
        prompt: 'Complete “The game was cancelled ___ the storm.”',
        choices: ['because', 'because of'], answer: 1,
        feedback: 'The storm is a noun phrase, so it follows because of.',
      },
      {
        prompt: 'Complete “The game was cancelled ___ a storm was coming.”',
        choices: ['because', 'because of'], answer: 0,
        feedback: 'A storm was coming is a clause with a subject and verb. Use because.',
      },
      {
        prompt: 'Which sentence gives the reason correctly?',
        choices: ['We left early because the traffic.', 'We left early because of there was traffic.', 'We left early because of the traffic.'], answer: 2,
        feedback: 'Because of takes the noun phrase the traffic. A complete clause would be because there was traffic.',
      },
    ],
    links: [
      ['first', 'clauses-and-noun-phrases', 'Review what a clause and a noun phrase look like.'],
      ['related', 'although-vs-despite', 'Compare the contrast connectors that use these patterns.'],
    ],
  },
  {
    id: 'the-twelve-form-tense-model',
    category: 'verb-tenses',
    title: 'The 12-form tense model',
    summary: 'Use the classroom model to see how time and aspect work together.',
    sections: [
      {
        title: 'Read the model in two directions',
        explanation: 'The familiar 12-form chart crosses three time-reference columns with four aspect rows. The future column here uses will. English also expresses future time with patterns such as be going to and the present continuous.',
        table: {
          headers: ['Form', 'Present', 'Past', 'Future with will'],
          rows: [
            ['Simple', 'I work', 'I worked', 'I will work'],
            ['Continuous', 'I am working', 'I was working', 'I will be working'],
            ['Perfect', 'I have worked', 'I had worked', 'I will have worked'],
            ['Perfect continuous', 'I have been working', 'I had been working', 'I will have been working'],
          ],
        },
      },
      {
        title: 'Look for the time reference',
        explanation: 'A continuous form often presents an action in progress around a point in time. A perfect form connects something earlier to a later point. A perfect continuous form typically focuses on an activity or its duration leading up to that point.',
        examples: [
          ['I worked in Paris in 2022.', 'The past simple places the work in a completed past period.'],
          ['I have worked here since 2022.', 'The present perfect connects the start in 2022 to the present.'],
          ['I had been working for two hours when you called.', 'The past perfect continuous describes the activity leading up to the call.'],
        ],
      },
    ],
    questions: [
      {
        prompt: 'Which form is “She has been working”?',
        choices: ['Present continuous', 'Present perfect continuous', 'Past perfect continuous'], answer: 1,
        feedback: 'Has is present, and has been working combines perfect have with a continuous form.',
      },
      {
        prompt: 'Which form presents the action as in progress at 8 pm yesterday?',
        choices: ['I was working at 8 pm yesterday.', 'I will be working at 8 pm.', 'I have worked at 8 pm before.'], answer: 0,
        feedback: 'Was working is the past continuous. It places the activity in progress at the stated point in the past.',
      },
      {
        prompt: 'Which form is “By Friday, I will have finished”?',
        choices: ['Future simple', 'Future continuous', 'Future perfect'], answer: 2,
        feedback: 'Will have finished presents the action as complete by a future point, Friday.',
      },
    ],
    links: [
      ['first', 'operators', 'Identify the auxiliaries that build the longer forms.'],
      ['related', 'active-and-passive-voice', 'See how voice and tense can vary independently.'],
    ],
  },
  ...languageLessons,
];
