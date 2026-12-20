export const languageLessons = [
  {
    id: 'decide-decision-and-decisive',
    category: 'word-formation',
    title: 'Decide, decision and decisive',
    summary: 'Choose the verb, noun, or adjective from the same word family.',
    sections: [
      {
        title: 'Find the job the word needs to do',
        explanation: 'Decide is a verb for making a choice. Decision is the noun for the choice itself. Decisive is an adjective that can describe a person who makes clear choices or something that settles an outcome.',
        examples: [
          ['We need to decide today.', 'After need to, use the base form of the verb.'],
          ['We made a decision today.', 'After a, use the noun decision. Learn make a decision as a group.'],
          ['Her final goal was decisive.', 'Decisive describes the goal. It settled the result.'],
        ],
      },
      {
        title: 'Keep the word family together',
        explanation: 'Record each new form with a short example. Use decide what to do, make a decision, and take decisive action as three different patterns.',
      },
    ],
    questions: [
      { prompt: 'Complete “We must ___ before Friday.”', choices: ['decision', 'decide', 'decisive'], answer: 1, feedback: 'After must, use the base verb decide.' },
      { prompt: 'Complete “She made a difficult ___.”', accepted: ['decision'], feedback: 'The noun decision follows a difficult.' },
      { prompt: 'Which word describes an action that settles the outcome?', choices: ['decisive', 'decide', 'decision'], answer: 0, feedback: 'Decisive is the adjective. A decisive action settles the outcome.' },
    ],
    links: [['practise', 'make-vs-do', 'Learn more expressions with make and do.']],
  },
  {
    id: 'make-vs-do',
    category: 'collocations',
    title: 'Make vs do',
    summary: 'Learn common combinations such as make a decision and do your homework.',
    sections: [
      {
        title: 'Learn the whole expression',
        explanation: 'Make often goes with a result, and do often goes with a task. Use this as a starting point and learn each common pairing as a unit.',
        examples: [
          ['make a decision, make a mistake, make progress', 'Each expression describes producing a result or change. Progress is uncountable here, so say make progress.'],
          ['do some research, do your homework, do the dishes', 'Each expression describes carrying out a task.'],
        ],
      },
      {
        title: 'Use both in one situation',
        explanation: 'Think of something you researched and a choice you made afterwards. Say what you did and what decision you made.',
        examples: [['I did some research and made a decision.', 'The past forms are did and made. The pairings stay the same.']],
      },
    ],
    questions: [
      { prompt: 'Complete “I usually ___ the dishes after dinner.”', choices: ['make', 'do'], answer: 1, feedback: 'Do the dishes is the usual expression for washing dishes.' },
      { prompt: 'Complete “We’re starting to ___ progress.”', accepted: ['make'], feedback: 'The expression is make progress.' },
      { prompt: 'Which sentence uses both expressions correctly?', choices: ['She did some research and made a decision.', 'She made some research and did a decision.'], answer: 0, feedback: 'Use do research for the task and make a decision for the choice.' },
    ],
    links: [['related', 'decide-decision-and-decisive', 'See how decision fits into its word family.']],
  },
  {
    id: 'look-up-and-find-out',
    category: 'phrasal-verbs',
    title: 'Look up and find out',
    summary: 'Talk about searching for information and discovering an answer.',
    sections: [
      {
        title: 'Look up information in a source',
        explanation: 'Use look up when you consult a source like a timetable, dictionary, or website. With a noun, both look up the address and look the address up work. A pronoun goes in the middle.',
        examples: [
          ['I looked up the address.', 'I searched for it in a source.'],
          ['I looked it up.', 'It goes between looked and up.'],
        ],
      },
      {
        title: 'Find out what you didn’t know',
        explanation: 'Use find out when you learn a fact. You can find out by looking something up, asking someone, or seeing what happens.',
        examples: [['I looked up the route and found out why the bus was late.', 'Looked up describes the search. Found out describes what I learned.']],
      },
    ],
    questions: [
      { prompt: 'Which sentence has the correct word order?', choices: ['I looked up it.', 'I looked it up.'], answer: 1, feedback: 'Put the pronoun between the verb and up.' },
      { prompt: 'Complete “We finally ___ out why the shop closed.”', accepted: ['found'], feedback: 'Found out describes a fact you learned in the past.' },
      { prompt: 'What does “Look up the opening hours” ask you to do?', choices: ['Search for the hours in a source.', 'Decide what the opening hours should be.'], answer: 0, feedback: 'Looking up the hours means consulting a source for information.' },
    ],
    links: [['related', 'english-for-technology', 'Practise describing everyday software problems.']],
  },
  {
    id: 'polite-disagreement',
    category: 'register',
    title: 'Polite disagreement',
    summary: 'Acknowledge the other person’s point and explain where you differ.',
    sections: [
      {
        title: 'Respond to the idea',
        explanation: 'In a work meeting, a short acknowledgement can show that you understood. Then state the specific concern or offer an alternative.',
        examples: [
          ['I see your point. I’m concerned about the deadline.', 'This recognises the other view and names the concern.'],
          ['I agree about the goal. Could we try a smaller launch first?', 'This identifies common ground and proposes a next step.'],
        ],
      },
      {
        title: 'Choose how direct to be',
        explanation: 'A close friend might be comfortable with I don’t think that’ll work. In a meeting, I’m not sure we can finish by Friday gives people a concrete point to discuss.',
      },
    ],
    questions: [
      { prompt: 'Which reply raises a concern constructively in a meeting?', choices: ['That’s a terrible idea.', 'I see the benefit. I’m concerned about the cost.', 'Whatever.'], answer: 1, feedback: 'This reply acknowledges the benefit and gives a specific reason for concern.' },
      { prompt: 'What does “I see your point” usually signal?', choices: ['I understand your argument.', 'I promise to do exactly what you suggest.'], answer: 0, feedback: 'You can understand someone’s argument and still disagree.' },
      { prompt: 'Which follow-up proposes an alternative?', choices: ['That’s obvious.', 'You always say that.', 'Could we test it with a smaller team first?'], answer: 2, feedback: 'A concrete suggestion moves the discussion forward.' },
    ],
    links: [['related', 'writing-a-polite-follow-up', 'Use clear, courteous language in work emails.']],
  },
  {
    id: 'english-for-technology',
    category: 'topic-vocabulary',
    title: 'English for technology',
    summary: 'Describe a bug, reproduce it, and communicate a temporary solution.',
    sections: [
      {
        title: 'State the expected and actual behaviour',
        explanation: 'A bug is a problem in software. To reproduce a bug is to make the same problem happen again by following the same steps.',
        examples: [
          ['I can reproduce the bug on mobile. Tap Save twice.', 'Identify where it happens and give the steps.'],
          ['Expected: the form saves. Actual: the page goes blank.', 'Give the intended result and the result you saw.'],
        ],
      },
      {
        title: 'Explain what users can do now',
        explanation: 'A workaround is a temporary way to carry on despite a problem. A fix changes the software so the problem no longer occurs.',
        examples: [['As a workaround, save the file from a desktop browser.', 'This gives users another way to complete the task while a fix is being prepared.']],
      },
    ],
    questions: [
      { prompt: 'What does “reproduce the bug” mean?', choices: ['Make the same problem happen again.', 'Publish a new version of the app.'], answer: 0, feedback: 'Reproducing the bug gives the team a reliable way to observe and investigate it.' },
      { prompt: 'What is a temporary way to keep working around a bug?', accepted: ['workaround', 'a workaround'], feedback: 'A workaround lets users continue while the underlying issue remains.' },
      { prompt: 'Which is actual behaviour in a bug report?', choices: ['The page should save.', 'The page goes blank when I tap Save.', 'Try using a bigger font.'], answer: 1, feedback: 'Actual behaviour is the result you see after following the steps.' },
    ],
    links: [['related', 'polite-disagreement', 'Practise raising a technical concern in a meeting.']],
  },
  {
    id: 'ship-vs-sheep',
    category: 'sounds',
    title: 'Ship vs sheep',
    summary: 'Practise the vowel difference in ship and sheep, sit and seat.',
    sections: [
      {
        title: 'Change the vowel',
        explanation: 'Ship and sheep differ by one sound. The vowel in sheep /ʃiːp/ is usually held longer, with your tongue high and forward. For ship /ʃɪp/, relax your tongue and lower it slightly. Practise both the position and the length.',
        examples: [
          ['ship / sheep', 'Keep the sh and p the same. Change the vowel in the middle.'],
          ['sit / seat', 'Sit has the vowel in ship. Seat has the vowel in sheep.'],
          ['fill / feel', 'Say the pair slowly, then use each word in a short sentence.'],
        ],
      },
      {
        title: 'Say the two versions',
        explanation: 'Read “I saw a ship” and “I saw a sheep” aloud. Alternate slowly three times, then say both at your usual speed.',
      },
    ],
    questions: [
      { prompt: 'Which word has the same vowel as sheep?', choices: ['ship', 'sit', 'seat'], answer: 2, feedback: 'Seat and sheep share the /iː/ sound.' },
      { prompt: 'Which word has the same vowel as ship?', choices: ['feel', 'fill', 'seat'], answer: 1, feedback: 'Fill and ship share the /ɪ/ sound.' },
      { prompt: 'Which sound changes between ship and sheep?', choices: ['The first sound', 'The middle vowel', 'The final sound'], answer: 1, feedback: 'The sh and p sounds stay the same.' },
    ],
    links: [['practise', 'stress-in-two-syllable-words', 'Practise how stress changes the sound of a word.']],
  },
  {
    id: 'stress-in-two-syllable-words',
    category: 'word-stress',
    title: 'Stress in two-syllable words',
    summary: 'Hear and practise the difference between REcord and reCORD.',
    sections: [
      {
        title: 'Give one syllable more prominence',
        explanation: 'A stressed syllable often sounds longer and clearer, with a change in pitch. Capital letters mark the stressed syllable in these examples.',
        examples: [
          ['a REcord', 'When record is a noun, the first syllable is stressed.'],
          ['to reCORD', 'When record is a verb, the second syllable is stressed.'],
          ['a PREsent / to preSENT', 'Say the noun first, then the verb. Tap once on the stressed syllable.'],
        ],
      },
      {
        title: 'Practise in a sentence',
        explanation: 'Say “I’ll reCORD it and keep a REcord.” These pairs follow a common pattern. Learn the stress of each new word when you hear it.',
      },
    ],
    questions: [
      { prompt: 'Which syllable is stressed in “a REcord”?', choices: ['The first', 'The second'], answer: 0, feedback: 'RE marks the strong first syllable of the noun.' },
      { prompt: 'How do you stress present in “I’ll present my idea”?', choices: ['PREsent', 'preSENT'], answer: 1, feedback: 'Present is a verb here, so the stress falls on SENT.' },
      { prompt: 'How do you stress record in “Can we record this?”', choices: ['reCORD', 'REcord'], answer: 0, feedback: 'As a verb, record has second-syllable stress.' },
    ],
    links: [['practise', 'stressing-new-information', 'Move from stress within words to stress across a sentence.']],
  },
  {
    id: 'stressing-new-information',
    category: 'sentence-stress',
    title: 'Stressing new information',
    summary: 'Use stress to make the most important part of your answer clear.',
    sections: [
      {
        title: 'Listen for what the question asks',
        explanation: 'Speakers often stress the word that gives new information or corrects a misunderstanding. Say the capitalised word with extra prominence in each answer.',
        examples: [
          ['Who booked the room? MAYA booked the room.', 'Maya is the new information.'],
          ['What did Maya book? Maya booked the ROOM.', 'The room is the new information.'],
          ['Did Maya cancel it? She BOOKED it.', 'Stress on booked corrects the earlier verb.'],
        ],
      },
      {
        title: 'Move the stress',
        explanation: 'Say “I wanted the blue one.” First imagine someone offered you a red one. Then imagine someone says Leo wanted it. Which word would you highlight each time?',
      },
    ],
    questions: [
      { prompt: 'Answer “Who called you?” Where would you put the main stress?', choices: ['MAYA called me.', 'Maya CALLED me.', 'Maya called ME.'], answer: 0, feedback: 'The person is the answer to who, so Maya takes the main stress.' },
      { prompt: 'You ordered tea, and someone brings you coffee. Which word would you stress?', choices: ['I', 'ordered', 'tea'], answer: 2, feedback: 'Tea contrasts with the coffee you were offered.' },
      { prompt: 'What changes when you say “MAYA booked it” instead of “Maya BOOKED it”?', choices: ['Which part you highlight', 'The past tense of booked'], answer: 0, feedback: 'The stress moves the focus from the action to the person.' },
    ],
    links: [['first', 'stress-in-two-syllable-words', 'Practise recognising a strong syllable.'], ['related', 'weak-forms-of-to-and-of', 'See what can happen to unstressed words.']],
  },
  {
    id: 'weak-forms-of-to-and-of',
    category: 'connected-speech',
    title: 'Weak forms of to and of',
    summary: 'Recognise common unstressed forms in everyday speech.',
    sections: [
      {
        title: 'Small words can have a shorter vowel',
        explanation: 'In connected speech, unstressed words often sound less clear than they do on their own. Before a consonant, unstressed to often sounds like /tə/. Unstressed of often sounds like /əv/. The /ə/ is the relaxed sound at the start of about.',
        examples: [
          ['go to work', 'Try saying to as /tə/ and give work the strongest stress.'],
          ['a cup of tea', 'Try saying of as /əv/. Keep the phrase moving towards tea.'],
        ],
      },
      {
        title: 'Recognise the full form too',
        explanation: 'A word can have a fuller vowel when it is stressed. In “I said TO Sam, not FROM Sam,” the contrast gives to prominence. Read both examples aloud at a comfortable speed.',
      },
    ],
    questions: [
      { prompt: 'Which can be a weak form of to before a consonant?', choices: ['/tə/', '/tiː/', '/teɪ/'], answer: 0, feedback: 'Unstressed to can use the relaxed vowel /ə/.' },
      { prompt: 'In “a cup of TEA”, which word can sound like /əv/?', accepted: ['of'], feedback: 'Of is unstressed and can take the weak form /əv/.' },
      { prompt: 'When is to more likely to keep a full vowel?', choices: ['When it is emphasised in a contrast.', 'Whenever another word follows it.'], answer: 0, feedback: 'Stress can bring out the full vowel, as in TO Sam, not FROM Sam.' },
    ],
    links: [['first', 'stressing-new-information', 'Identify the words receiving the strongest stress.']],
  },
  {
    id: 'intonation-in-question-tags',
    category: 'intonation',
    title: 'Intonation in question tags',
    summary: 'Hear how rising and falling pitch can change what a tag is asking.',
    sections: [
      {
        title: 'Say the same words with two intentions',
        explanation: 'A rise often signals that you are genuinely checking something. A fall often signals that you expect the other person to agree. Context and tone also affect how a question tag is understood.',
        examples: [
          ['The shop closes at six, doesn’t it? ↗', 'With a rise, you may be unsure and asking for confirmation.'],
          ['The shop closes at six, doesn’t it? ↘', 'With a fall, you may be reminding someone and expecting agreement.'],
        ],
      },
      {
        title: 'Practise with a real situation',
        explanation: 'Say “We’ve got time, haven’t we?” with a rise while checking a departure time. Say it with a fall while reassuring a friend.',
      },
    ],
    questions: [
      { prompt: 'You are genuinely unsure about the time. Which contour often fits the tag?', choices: ['A rise', 'A fall'], answer: 0, feedback: 'A rise commonly signals that you are checking the information.' },
      { prompt: 'You both know the room is cold. Which contour often fits “It’s cold, isn’t it?”', choices: ['A rise', 'A fall'], answer: 1, feedback: 'A fall often fits when you expect the listener to agree.' },
      { prompt: 'What differs between the two shop examples?', choices: ['The word order', 'The verb tense', 'The pitch on the tag'], answer: 2, feedback: 'The words stay the same while the pitch changes.' },
    ],
    links: [['first', 'short-answers-and-question-tags', 'Review how to form a question tag.']],
  },
  {
    id: 'finding-the-main-idea',
    category: 'main-ideas',
    title: 'Finding the main idea',
    summary: 'Choose a summary that covers the whole text and its central point.',
    sections: [
      {
        title: 'Read for the big picture',
        explanation: 'Read the passage once. Ask what it is about and what the writer wants you to understand about that topic.',
        passage: [
          'When the local library extended its evening hours, it expected most extra visits to come from university students. Instead, many of the first visitors were people who worked during the day. Some arrived to use the printers, while others brought their children to choose books after dinner.',
          'After a month the library asked evening visitors what else would help. The most common request was a quiet place to work, so it moved a reading group to another room and kept the back tables free. The longer hours gave a new set of readers access, and their feedback helped the library serve them better.',
        ],
      },
      {
        title: 'Test your summary',
        explanation: 'Read your summary and check whether both paragraphs support it. A specific example may be true but cover only one sentence. A broad claim about all libraries goes beyond what this piece describes.',
      },
    ],
    questions: [
      { prompt: 'Which sentence best captures the main idea?', choices: ['The library bought new printers.', 'Longer opening hours brought new visitors, and their feedback shaped what the library offered.', 'University students stopped visiting the library.'], answer: 1, feedback: 'This choice covers the change in access and the response to feedback.' },
      { prompt: 'Which detail supports the point that new people could visit?', choices: ['Some visitors came after working during the day.', 'The request for quieter tables was the most common.', 'The reading group moved rooms.'], answer: 0, feedback: 'Evening visits made the library accessible to people who were working earlier.' },
      { prompt: 'What is the second paragraph mainly about?', choices: ['Why people print documents after dinner.', 'How the library responded to requests from evening visitors.'], answer: 1, feedback: 'The paragraph describes what visitors requested and how the library responded.' },
    ],
    links: [['practise', 'scanning-for-details', 'Practise finding a specific detail when you already know what you need.'], ['related', 'topic-sentences', 'Use the same idea to give your own paragraphs a clear focus.']],
  },
  {
    id: 'scanning-for-details',
    category: 'details',
    title: 'Scanning for details',
    summary: 'Find dates, times, and conditions quickly in a practical notice.',
    sections: [
      {
        title: 'Read the workshop notice',
        explanation: 'Scan for the key word or number in your question. Then read the surrounding sentence carefully, especially words such as by, before, or after.',
        passage: [
          'The community bicycle workshop runs on Saturday 14 March from 10 am to noon. Bring your own bicycle and wear closed shoes. Basic tools are provided. If you need a replacement part, the tutor will tell you what to buy during the session.',
          'Reserve a place by 5 pm on Thursday. The workshop is free if you live in the neighbourhood. Other visitors pay $8 at the door. Anyone who needs to cancel should email the centre by Friday morning so another visitor can take their place.',
        ],
      },
      {
        title: 'Check what the detail applies to',
        explanation: 'This notice gives one deadline for booking and another for cancelling. Find the verb closest to each deadline before you choose an answer.',
      },
    ],
    questions: [
      { prompt: 'When is the deadline to reserve a place?', choices: ['Friday morning', 'Saturday at noon', 'Thursday at 5 pm'], answer: 2, feedback: 'Thursday at 5 pm goes with reserve. Friday morning is the cancellation deadline.' },
      { prompt: 'How much does a visitor from outside the neighbourhood pay?', choices: ['$0', '$8', '$14'], answer: 1, feedback: 'The free place is for people who live in the neighbourhood. Other visitors pay $8.' },
      { prompt: 'What are participants told to bring?', choices: ['Their own bicycle', 'A full set of tools', 'A replacement part'], answer: 0, feedback: 'Bring your own bicycle. The workshop supplies basic tools.' },
    ],
    links: [['related', 'finding-the-main-idea', 'Use skimming when you need the overall message.'], ['practise', 'reading-between-the-lines', 'Use details as clues to what the writer implies.']],
  },
  {
    id: 'reading-between-the-lines',
    category: 'inference',
    title: 'Reading between the lines',
    summary: 'Draw a conclusion from clues and check how strongly the text supports it.',
    sections: [
      {
        title: 'Read the message about a class',
        explanation: 'An inference is something you work out from the text. Read this short message and look for clues that point to a likely conclusion.',
        passage: [
          '“A quick update about tonight’s photography class. The park paths are still wet, and the forecast says the rain will start again after six. Please bring your camera as planned and meet me in Room 4 at the usual time. I’ve put a few lamps and objects on the tables so we can still practise using light. If the paths dry out, we’ll try the park next week.”',
        ],
      },
      {
        title: 'Separate the clue from the conclusion',
        explanation: 'The writer explicitly asks everyone to meet in Room 4. Wet paths and the prepared lamps suggest that the original outdoor activity will happen indoors. You can point to these details to justify your inference.',
      },
    ],
    questions: [
      { prompt: 'What was most likely the original plan for tonight?', choices: ['Take photos in the park.', 'Repair the room lights.', 'Cancel the class.'], answer: 0, feedback: 'The wet paths and the plan to try the park next week point to an original outdoor activity.' },
      { prompt: 'What does the message say directly?', choices: ['The next outdoor class is guaranteed.', 'Meet in Room 4 at the usual time.', 'The tutor may arrive late.'], answer: 1, feedback: 'The meeting place and usual time appear explicitly in the message.' },
      { prompt: 'What can you reasonably conclude about next week?', choices: ['It is certain to be held in the park.', 'The class is already cancelled.', 'An outdoor session depends on the paths drying out.'], answer: 2, feedback: 'The word if makes the outdoor plan conditional.' },
    ],
    links: [['first', 'scanning-for-details', 'Practise finding the exact clues in a text.'], ['related', 'connecting-claims-and-evidence', 'Make your own conclusions easier for a reader to follow.']],
  },
  {
    id: 'topic-sentences',
    category: 'paragraphs',
    title: 'Topic sentences',
    summary: 'Write an opening sentence that gives a paragraph a clear focus.',
    sections: [
      {
        title: 'State an idea you can develop',
        explanation: 'A topic sentence often comes near the start of a paragraph. It tells the reader what the paragraph is about and gives you a point to explain, support, or illustrate.',
        examples: [
          ['Public libraries are useful.', 'This gives a topic but leaves the reader unsure about the particular benefit you will explain.'],
          ['Public libraries give jobseekers a quiet place to apply for work.', 'This gives one clear benefit. Details about computers, internet access, and help with applications would fit.'],
        ],
      },
      {
        title: 'Write a short paragraph',
        explanation: 'Write three sentences about one benefit of studying with a partner. Start with a topic sentence, then add an example and a sentence explaining why it matters.',
        model: ['Studying with a partner helps you notice mistakes. When my partner hears me say “she go”, she can ask me to try it again. Getting that feedback while I’m speaking helps me remember the correct form next time.'],
      },
    ],
    questions: [
      { prompt: 'Which would be the clearest opening for a paragraph about the benefits of walking to work?', choices: ['Walking to work adds everyday exercise to your routine.', 'Transport is important.', 'The pavement outside my office is grey.'], answer: 0, feedback: 'This sentence identifies a specific benefit that the rest of the paragraph can explain.' },
      { prompt: 'Which detail supports “A short walk before work can improve concentration”?', choices: ['My trainers are blue.', 'I find it easier to focus on my first task after walking for twenty minutes.', 'The office was painted last year.'], answer: 1, feedback: 'This detail connects the short walk to the stated benefit.' },
      { prompt: 'What would you do with an interesting sentence unrelated to your topic?', choices: ['Give it an exclamation mark.', 'Move it into a paragraph where it supports the main idea.'], answer: 1, feedback: 'A paragraph stays coherent when its details support a shared point.' },
    ],
    links: [['practise', 'connecting-claims-and-evidence', 'Build the reasoning after your topic sentence.']],
  },
  {
    id: 'connecting-claims-and-evidence',
    category: 'cohesion',
    title: 'Connecting claims and evidence',
    summary: 'Support a claim with evidence and explain how the evidence helps your case.',
    sections: [
      {
        title: 'Give your reader three pieces',
        explanation: 'A claim is the point you make. Evidence is a relevant observation, example, or source. An explanation shows how that evidence supports the point. The following example uses an imaginary class survey.',
        examples: [
          ['Claim', 'An evening study session could suit more learners in this class.'],
          ['Evidence', 'In a survey of 20 learners, 14 said they could only attend after 6 pm.'],
          ['Explanation', 'An evening session would give those learners a chance to attend.'],
        ],
      },
      {
        title: 'Write a short argument',
        explanation: 'Use this fictional result. Nine of twelve learners asked for more speaking practice. Write three sentences proposing one change to the next lesson. Explain what the result supports and keep your conclusion within the group surveyed.',
        model: ['The next lesson should include an extra speaking activity. Nine of the twelve learners asked for more speaking practice. A short pair task would give those learners more time to use English aloud.'],
      },
    ],
    questions: [
      { prompt: 'Which statement is evidence for offering a later session?', choices: ['Fourteen of twenty learners said they could only attend after 6 pm.', 'A later session is always best.', 'Classes need a room.'], answer: 0, feedback: 'The survey result gives a specific observation about learners’ availability.' },
      { prompt: 'Which sentence explains why the survey result matters?', choices: ['The survey had one question.', 'An evening session would let those learners attend.', 'Evening starts at different times in different places.'], answer: 1, feedback: 'This explains the connection between the evidence and the proposed change.' },
      { prompt: 'What does the class survey support?', choices: ['Everyone everywhere prefers evening classes.', 'The surveyed group includes learners who need an evening option.'], answer: 1, feedback: 'Draw a conclusion about the people the survey actually covered.' },
    ],
    links: [['first', 'topic-sentences', 'Give your paragraph a clear opening claim.'], ['related', 'reading-between-the-lines', 'Judge what conclusions a text supports.']],
  },
  {
    id: 'writing-a-polite-follow-up',
    category: 'professional-writing',
    title: 'Writing a polite follow-up',
    summary: 'Refer to an earlier message and make a specific request without sounding impatient.',
    sections: [
      {
        title: 'Give context, then ask for a next step',
        explanation: 'Name the earlier message or topic in your first line. State what you need and give a deadline if there is a real reason for one.',
        examples: [
          ['I’m following up on the draft I sent on Monday.', 'The reader immediately knows which message you mean.'],
          ['Could you send your comments by Thursday? That would give us time to revise before Friday’s meeting.', 'The request is specific and explains why the timing matters.'],
        ],
      },
      {
        title: 'Write your own follow-up',
        explanation: 'You sent Sam a schedule on Tuesday. You need confirmation by Friday so you can reserve a room. Write a short email with a clear subject and a polite request.',
        model: [
          'Subject — Confirmation of next week’s schedule',
          'Hi Sam,',
          'I’m following up on the schedule I sent on Tuesday. Could you confirm by Friday whether these times work for you? I’d like to reserve the room before the weekend.',
          'Thanks, Alex',
        ],
      },
    ],
    questions: [
      { prompt: 'Which opening gives useful context?', choices: ['I’m following up on the schedule I sent on Tuesday.', 'Have you seen my email yet?'], answer: 0, feedback: 'The first line names both the topic and the earlier message.' },
      { prompt: 'Which request is polite and specific?', choices: ['Reply ASAP.', 'Could you confirm the times by Friday so I can reserve the room?'], answer: 1, feedback: 'This gives the reader an action, a deadline, and a reason.' },
      { prompt: 'Which subject line helps the recipient identify the request?', choices: ['Important', 'Hello again', 'Confirmation of next week’s schedule'], answer: 2, feedback: 'A clear subject line lets the reader understand the purpose at a glance.' },
    ],
    links: [['related', 'polite-disagreement', 'Use the same attention to tone when you disagree at work.']],
  },
];
