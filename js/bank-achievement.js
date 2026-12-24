/* GateBuddy – bank-achievement.js
   Grade 6 reading passages (original) and multi-step mathematics generators.
   Load after questions.js. */
(function () {
  'use strict';
  var GB = window.GB, U = GB.util, fmt = U.fmt;

  GB.bank.passages = [
    { title: 'A Library of Seeds', text: [
      'Deep inside a frozen mountain on a Norwegian island, more than a million packets of seeds sit on metal shelves. The Svalbard Global Seed Vault, opened in 2008, does not sell seeds or plant them. Its shelves hold copies. Seed collections around the world send duplicates to Svalbard so that if a collection is ruined by war, flood, or simple equipment failure, its plants are not lost forever.',
      'The vault proved its worth sooner than many expected. In 2015, scientists who had been forced to leave their seed collection in Syria asked for some of their own packets back. They planted them in Lebanon and Morocco, harvested new seeds, and later returned fresh copies to the vault. The mountain had done exactly what it was built to do: nothing at all, until the day it was needed.' ] },
    { title: 'The Clock on the Bench', text: [
      'Every Saturday, Imani’s grandfather handed her a broken clock and a small screwdriver and went back to his own work. He never told her what was wrong. “Listen to it first,” was all he would say.',
      'This week’s clock had been on the bench for an hour while Imani turned it over in her hands. It ran, but it always ran slow. She had cleaned the gears. She had checked the spring. Twice she had opened her mouth to ask for help, and twice she had closed it, because she already knew what he would say.',
      'Then she stopped looking and tilted the clock beside her ear. Tick, tick, tick, and then, once in every turn of the gear, nothing. A beat was missing. She counted along the gear with her fingernail until she felt it: one tooth, bent so slightly that the light had hidden it.',
      'Across the shop, her grandfather did not look up. But he had stopped working, and he was smiling at the lamp in front of him.' ] },
    { title: 'Why Cities Stay Warm', text: [
      'On a summer evening, a city can be several degrees warmer than the farmland around it. Scientists call this the urban heat island effect. Dark roofs and pavement absorb sunlight all day and release the heat slowly after sunset. Air conditioners and engines add more. Meanwhile, cities have fewer trees, which cool the air by giving off water vapor and by providing shade.',
      'Some cities have begun painting roofs white so that they reflect sunlight. The idea is appealing because it is cheap and quick. Still, a reflective roof cools mainly the building beneath it, and in winter that building may need extra heating. Trees cost more and take years to grow, but they cool streets as well as buildings, and they do so only when leaves are out, in the season when cooling is wanted. For many planners, the question is not which method to choose but how to combine them.' ] },
    { title: 'Eight Arms, Many Minds', text: [
      'When you reach into a backpack for a pencil, your fingers send messages to your brain, and your brain sends back orders about where to move next. An octopus is organized differently. About two-thirds of its nerve cells are not in its head but in its arms. Each arm can taste, touch, and make many small decisions without waiting for instructions.',
      'Researchers have watched an octopus arm reach into a crack, find a crab, and pull it out while the animal’s eyes were turned elsewhere. The brain seems to give a general goal, such as “search there,” and the arm works out the details. One scientist has compared the arrangement to a band without a conductor: every player listens, adjusts, and carries on.',
      'The comparison is useful but not perfect. An octopus’s brain can overrule its arms when it needs to, for example when the animal must guide a single arm through a maze using only its eyes.' ] },
    { title: 'Two Views on Later School Start Times', text: [
      'Text 1: Middle schools should start no earlier than 8:30. During the early teen years, the body’s natural clock shifts, making it hard to fall asleep before about eleven. A student who must wake at six is therefore losing sleep no matter how responsible she is. Tired students learn less. Schools cannot change biology, but they can change a schedule.',
      'Text 2: No one disputes that students need sleep. But a later start is not a free gift. In many districts the same buses serve several schools, so moving one bell moves them all. Practices end after dark, and older students who care for younger brothers and sisters may not get home in time. Before a district changes its schedule, it should show how it will solve these problems instead of assuming that families will.' ] },
    { title: 'The Summer London Held Its Nose', text: [
      'In the hot summer of 1858, the River Thames in London smelled so terrible that lawmakers in the riverside Parliament building soaked their curtains in chemicals to mask it. The river had become an open sewer for more than two million people. For years, experts had asked for a solution, and for years the government had delayed because of the cost. Now the smell had reached the lawmakers themselves. Within weeks, they approved the money.',
      'The engineer Joseph Bazalgette designed a vast network of brick tunnels to carry waste away from the city. Most people at the time believed that bad smells caused diseases such as cholera. They were mistaken; cholera is spread by dirty water. Yet the tunnels, built partly for the wrong reason, worked. By keeping sewage out of the drinking supply, they helped end the city’s cholera outbreaks. Bazalgette also made the main tunnels far larger than the population required, and parts of his system are still in use today.' ] },
    { title: 'Board Four', text: [
      'Theo had practiced the opening so many times that his hands moved the pieces before he had finished thinking. Across the board sat a girl of about nine who had brought a stuffed rabbit and set it beside the clock. Theo almost felt sorry for her.',
      'Twelve moves later he was no longer sorry. She had answered every one of his memorized moves with something slightly odd, something not in the book, and each time she had looked not at the pieces but at him, as though checking whether he was still awake.',
      'When it was over, Theo shook her hand and wrote the result on his score sheet. Then he did something he had not done after any of his wins that year. He turned the sheet over and began writing down questions.' ] },
    { title: 'Testing the Bean Plants', text: [
      'A sixth-grade class wanted to know whether music affects how fast bean plants grow. The students placed ten plants in a room where music played for six hours a day and ten plants in a silent room. After three weeks, the plants in the music room averaged 24 centimeters tall and the plants in the silent room averaged 19 centimeters. “Music makes plants grow faster,” one student announced.',
      'Another student, Priya, was not convinced. She pointed out that the music room had large south-facing windows, while the silent room had only one small window facing north. The class agreed to repeat the experiment. This time, they switched the rooms: music played in the room with the small window, and the sunny room was silent. After three weeks, the plants in the sunny, silent room averaged 23 centimeters. The plants with music averaged 18.' ] }
  ];

  GB.bank.rd = [
    { p: 0, d: 1, q: 'What is the main purpose of the Svalbard Global Seed Vault?', rule: 'Find the line that explains why the vault exists: it holds duplicates “so that if a collection is ruined … its plants are not lost forever.”', o: [
      ['To protect backup copies of seeds in case other collections are lost', 'The passage says its shelves hold copies that protect against war, flood, or equipment failure.'],
      ['To develop new plants that can survive in freezing places', 'The cold preserves the seeds. The passage never says that new plants are developed there.'],
      ['To sell rare seeds to farmers around the world', 'The passage says directly that the vault “does not sell seeds.”'],
      ['To give scientists a safe place to live and work during wars', 'The vault stores seeds. The scientists planted theirs in Lebanon and Morocco.']] },
    { p: 0, d: 2, q: 'The example of the scientists from Syria is included mainly to', rule: 'The paragraph opens with its point: “The vault proved its worth.” The example is the proof.', o: [
      ['show that the vault has already succeeded at its purpose', 'The story supports the first sentence of the paragraph, that the vault “proved its worth.”'],
      ['argue that seed collections should be moved out of cities', 'The passage makes no argument about where collections should be.'],
      ['explain how seeds are kept cold inside the mountain', 'The example is about using the seeds, not storing them.'],
      ['suggest that the vault is too difficult for scientists to use', 'The scientists asked for their packets and received them, so this is the opposite of what happened.']] },
    { p: 0, d: 3, q: 'In the last sentence, the author says the mountain did “nothing at all, until the day it was needed.” What does the author mean?', rule: 'Connect the last sentence to the purpose of a backup: it waits, and waiting is its job.', o: [
      ['The vault’s job is to wait quietly and be ready, and it did that job well', 'The sentence begins “had done exactly what it was built to do,” so the waiting is praised.'],
      ['The vault was a waste of money before 2015', 'The phrase “exactly what it was built to do” is approving, not critical.'],
      ['The workers at the vault were not doing their jobs', 'The passage does not mention workers or criticize anyone.'],
      ['The vault was closed until the scientists asked for help', 'It opened in 2008 and was storing seeds all along.']] },
    { p: 0, d: 2, q: 'Which detail best shows that the scientists used the vault responsibly?', rule: 'Responsible use of a backup means putting it back for the next emergency.', o: [
      ['They “later returned fresh copies to the vault.”', 'Replacing what they took keeps the backup complete for the future.'],
      ['They “had been forced to leave their seed collection in Syria.”', 'This explains why they needed help, not how they used the vault.'],
      ['The vault holds “more than a million packets of seeds.”', 'This is about the size of the vault, not about the scientists.'],
      ['They “asked for some of their own packets back.”', 'Asking shows that they needed the seeds. Returning copies is what shows responsibility.']] },

    { p: 1, d: 1, q: 'Why does Imani close her mouth instead of asking for help?', rule: 'The passage gives the reason: “because she already knew what he would say.”', o: [
      ['She knows her grandfather will only tell her to listen to the clock', 'He always says “Listen to it first,” and she “already knew what he would say.”'],
      ['She is afraid her grandfather will be angry with her', 'Nothing shows that he is ever angry. He ends the story smiling.'],
      ['She has already figured out what is wrong with the clock', 'At that point she has worked for an hour and is still stuck.'],
      ['She does not want her grandfather to know she broke it', 'The clock was already broken when he gave it to her.']] },
    { p: 1, d: 2, q: 'What finally allows Imani to find the problem?', rule: 'Look at the turning point: “Then she stopped looking and tilted the clock beside her ear.”', o: [
      ['She follows her grandfather’s advice and pays attention to the sound', 'Hearing the missing beat leads her to the bent tooth.'],
      ['She cleans the gears and tightens the spring', 'She had already cleaned the gears and checked the spring, and neither solved the problem.'],
      ['She holds the clock under a brighter lamp', 'The light “had hidden” the bent tooth. Looking harder did not help.'],
      ['She asks her grandfather to point out the damage', 'She never asks him.']] },
    { p: 1, d: 3, q: 'What does the last paragraph suggest about the grandfather?', rule: 'Combine two clues: he “had stopped working” and he “was smiling.”', o: [
      ['He had been quietly following her progress and is proud of her', 'He stopped working because he was listening, and he smiles when she succeeds.'],
      ['He is too busy with his own work to notice what she did', 'The passage says he had stopped working.'],
      ['He is amused that she took so long to find a simple problem', 'The tooth was bent “so slightly that the light had hidden it,” so it was not simple.'],
      ['He has just finished repairing a lamp and is pleased with it', 'He is looking toward the lamp, but his smile comes right after her discovery.']] },
    { p: 1, d: 2, q: 'Which sentence best states a theme of the passage?', rule: 'A theme is a general idea that the whole story supports, not just one event.', o: [
      ['People often learn best when they are given the chance to work something out themselves', 'He never tells her what is wrong, and she solves it by using his method on her own.'],
      ['Old objects are usually more valuable than new ones', 'The story does not compare old and new objects.'],
      ['It is better to ask for help than to waste time', 'The story points the other way. She succeeds without asking.'],
      ['Family businesses should be passed on to the youngest members', 'Nobody discusses who will own the shop.']] },

    { p: 2, d: 1, q: 'According to the passage, why do cities stay warm after sunset?', rule: 'The passage says dark roofs and pavement “absorb sunlight all day and release the heat slowly after sunset.”', o: [
      ['Roofs and pavement give off heat they absorbed during the day', 'This matches the sentence about absorbing sunlight and releasing heat slowly.'],
      ['White roofs reflect sunlight back onto the streets', 'White roofs are described as a way to cool buildings, not as a cause of heat.'],
      ['Trees trap warm air close to the ground', 'The passage says trees cool the air.'],
      ['Farmland around the city sends warm air toward it', 'The farmland is cooler than the city.']] },
    { p: 2, d: 2, q: 'As used in the passage, “appealing” most nearly means', rule: 'Replace the word with each option: “The idea is ___ because it is cheap and quick.”', o: [
      ['attractive', 'Being cheap and quick makes an idea attractive.'],
      ['pleading', 'This is another meaning of appealing, as in appealing for help, but an idea cannot plead.'],
      ['beautiful', 'The reason given is cost and speed, not looks.'],
      ['unusual', 'Being cheap and quick does not make an idea unusual.']] },
    { p: 2, d: 3, q: 'What advantage of trees over white roofs does the author emphasize?', rule: 'The author compares them directly: trees “cool streets as well as buildings, and they do so only when leaves are out.”', o: [
      ['They cool a wider area and mostly in the season when cooling is needed', 'Both parts are in the passage: streets as well as buildings, and only when leaves are out.'],
      ['They cost less and work sooner', 'The passage says the opposite. Trees cost more and take years to grow.'],
      ['They keep buildings warm throughout the winter', 'The passage says white roofs may raise heating needs. It does not say that trees warm buildings.'],
      ['They absorb the heat given off by engines and air conditioners', 'The passage does not say this. Trees cool with shade and water vapor.']] },
    { p: 2, d: 3, q: 'Which statement would the author most likely agree with?', rule: 'The last sentence gives the author’s view: the question is “how to combine them.”', o: [
      ['A city will usually do better with several cooling methods than with only one', 'This restates the idea that methods should be combined.'],
      ['Cities should stop painting roofs white', 'The author lists a drawback but still includes white roofs in the combination.'],
      ['The urban heat island effect cannot be reduced', 'The passage describes ways to reduce it.'],
      ['Cost should be the only thing planners consider', 'The author also weighs time, area cooled, and season.']] },

    { p: 3, d: 1, q: 'What is the main idea of the passage?', rule: 'The main idea must cover all three paragraphs: where the nerve cells are, how arms act, and how the brain can still take over.', o: [
      ['An octopus’s arms can handle many tasks on their own, although the brain can still take control', 'This covers the independent arms and the limit described in the last paragraph.'],
      ['Octopuses are more intelligent than humans', 'The passage says that they are organized differently, not that they are smarter.'],
      ['An octopus’s brain has no control over its arms', 'The last paragraph says that the brain can overrule them.'],
      ['Octopuses use their arms mainly to find crabs', 'The crab is one example, not the main idea.']] },
    { p: 3, d: 2, q: 'Why does the author begin with the example of reaching into a backpack?', rule: 'The next sentence says, “An octopus is organized differently.” The example sets up a contrast.', o: [
      ['To describe how the human body works so that the difference is clear', 'The reader first sees a brain giving orders, then learns that an octopus is different.'],
      ['To suggest that students should keep their backpacks organized', 'The backpack is only an example. Neatness is not the topic.'],
      ['To show that octopuses search for things exactly as people do', 'The passage points out a difference, not a similarity.'],
      ['To prove that human hands are faster than octopus arms', 'Speed is never compared.']] },
    { p: 3, d: 2, q: 'In the comparison to “a band without a conductor,” the players stand for the octopus’s', rule: 'Match the parts: players who “listen, adjust, and carry on” without a leader are like the parts that act without orders.', o: [
      ['arms', 'The arms sense things and make small decisions without waiting for instructions.'],
      ['brain', 'The brain would be the conductor, which the comparison leaves out.'],
      ['eyes', 'The eyes are turned elsewhere while the arm works.'],
      ['prey', 'The crab is what the arm finds. It is not part of the arrangement.']] },
    { p: 3, d: 3, q: 'Why does the author say the comparison is “not perfect”?', rule: 'Read the sentence right after it: the brain “can overrule its arms when it needs to.”', o: [
      ['Because an octopus’s brain sometimes does direct its arms', 'A band without a conductor has no leader at all, but an octopus’s brain can step in.'],
      ['Because octopuses cannot hear music', 'The author is discussing how the arms are organized, not hearing.'],
      ['Because most bands have fewer than eight players', 'The number of players is not the problem described.'],
      ['Because each arm makes the same decision at the same time', 'The passage describes one arm acting alone.']] },

    { p: 4, d: 2, q: 'On which point would the authors of both texts most likely agree?', rule: 'Look for an idea stated in both texts. Text 2 opens with “No one disputes that students need sleep.”', o: [
      ['Getting enough sleep is important for students', 'Text 1 is built on this idea, and Text 2 accepts it in its first sentence.'],
      ['Every middle school should start at 8:30 or later', 'Only Text 1 says this. Text 2 wants problems solved first.'],
      ['Bus schedules are easy to change', 'Text 2 says that moving one bell moves them all. Text 1 does not mention buses.'],
      ['Students stay up late because they are irresponsible', 'Text 1 argues the opposite: the cause is the body’s clock.']] },
    { p: 4, d: 2, q: 'How does the author of Text 1 support the claim that early start times cause lost sleep?', rule: 'Follow the reasoning: the body’s clock shifts, so sleep comes late, so an early alarm cuts it short.', o: [
      ['By explaining a natural change in the body during the early teen years', 'The text says that the natural clock shifts, making it hard to fall asleep before about eleven.'],
      ['By describing one student’s test scores', 'No scores are given.'],
      ['By comparing two districts with different schedules', 'No districts are compared.'],
      ['By quoting parents who want a later start', 'No one is quoted.']] },
    { p: 4, d: 3, q: 'How would the author of Text 2 most likely respond to the last sentence of Text 1?', rule: 'Text 1 ends by saying schools “can change a schedule.” Text 2’s whole point is that such a change has effects that must be planned for.', o: [
      ['By saying that a schedule can be changed only after its effects on families are planned for', 'Text 2 asks districts to show how they will solve the problems first.'],
      ['By saying that the science about sleep is wrong', 'Text 2 does not challenge the science.'],
      ['By saying that students should simply go to bed earlier', 'Text 2 never suggests this.'],
      ['By saying that schools should start even later than 8:30', 'Text 2 is cautious about any later start.']] },
    { p: 4, d: 2, q: 'In Text 2, the phrase “not a free gift” suggests that a later start', rule: 'The sentences that follow list costs: buses, dark practices, and child care.', o: [
      ['would have costs that people may overlook', 'The next sentences list problems that a later start creates.'],
      ['would require students to pay for the bus', 'The “cost” is not a fee. It is trouble for families and districts.'],
      ['would be a reward for good students', 'Rewards are not discussed.'],
      ['would be less useful than a longer school day', 'A longer day is never mentioned.']] },

    { p: 5, d: 2, q: 'According to the passage, why did lawmakers finally approve the money?', rule: 'Notice the order: “Now the smell had reached the lawmakers themselves. Within weeks, they approved the money.”', o: [
      ['The problem had begun to affect them directly', 'The smell reached their own building, and they acted within weeks.'],
      ['Experts asked for a solution for the first time', 'Experts had been asking for years.'],
      ['The cost of the project had fallen', 'The passage never says that the price changed.'],
      ['Doctors proved that cholera is spread by dirty water', 'Most people still believed that smells caused the disease.']] },
    { p: 5, d: 3, q: 'What does the author mean by saying that the tunnels were “built partly for the wrong reason”?', rule: 'The sentences before it explain the mistaken belief that bad smells caused disease.', o: [
      ['People wanted to stop smells, which they wrongly thought caused disease', 'The real cause was dirty water, but removing the sewage solved both problems.'],
      ['Bazalgette cared more about fame than about health', 'The passage says nothing about his motives.'],
      ['The tunnels were meant to bring in drinking water', 'They were designed to carry waste away.'],
      ['The government wanted to spend all of its money', 'The government had delayed because of the cost.']] },
    { p: 5, d: 2, q: 'Which detail best supports the idea that Bazalgette planned for the future?', rule: 'Look for a choice that went beyond what was needed at the time.', o: [
      ['He “made the main tunnels far larger than the population required.”', 'Building bigger than necessary leaves room for a city to grow.'],
      ['Lawmakers “soaked their curtains in chemicals.”', 'This shows how bad the smell was. It is not about Bazalgette.'],
      ['Experts had asked for a solution “for years.”', 'This shows a delay before he was given the job.'],
      ['The river served “more than two million people.”', 'This describes the size of the problem, not his planning.']] },
    { p: 5, d: 3, q: 'Which title would best fit the passage?', rule: 'A good title covers the whole passage: the crisis, the decision, and the lasting result.', o: [
      ['How a Terrible Smell Led to a Lasting Solution', 'It connects the smell, the decision, and the tunnels still in use.'],
      ['The Life of Joseph Bazalgette', 'The passage covers only one project of his.'],
      ['Why Cholera No Longer Exists', 'The passage says that outbreaks ended in the city, not that the disease disappeared.'],
      ['The History of Parliament’s Curtains', 'The curtains are one small detail.']] },

    { p: 6, d: 2, q: 'At the beginning of the match, Theo is best described as', rule: 'His feelings are shown by “Theo almost felt sorry for her.”', o: [
      ['overconfident', 'He judges her by her age and her toy and expects to win easily.'],
      ['nervous', 'His hands move easily, and he feels sorry for his opponent.'],
      ['curious', 'He becomes curious at the end, not at the beginning.'],
      ['angry', 'Nothing in the opening shows anger.']] },
    { p: 6, d: 3, q: 'What is the most important reason that the girl’s moves trouble Theo?', rule: 'Connect two details: his moves are “memorized,” and hers are “not in the book.”', o: [
      ['They take him out of the patterns he has memorized and force him to think', 'His preparation depends on expected replies, and she does not give them.'],
      ['They break the rules of the game', 'Her moves are “slightly odd,” not illegal.'],
      ['They are played much faster than his', 'Her speed is not described.'],
      ['They are the same moves he had planned to use', 'They are unlike anything in the book.']] },
    { p: 6, d: 3, q: 'What does Theo’s action at the end of the passage suggest?', rule: 'He does something he “had not done after any of his wins”: he writes down questions.', o: [
      ['He sees that the loss can teach him more than his wins did', 'He starts asking questions, which his wins had never led him to do.'],
      ['He plans to complain about the result', 'He shook her hand and wrote down the result himself.'],
      ['He has decided to stop playing', 'Writing questions shows that he is more interested, not less.'],
      ['He forgot to record the final score', 'The passage says that he wrote the result on the sheet.']] },
    { p: 6, d: 2, q: 'The author tells readers about the stuffed rabbit mainly to', rule: 'Ask what the detail makes Theo, and the reader, assume.', o: [
      ['show why Theo underestimates his opponent', 'The toy makes her seem like a little child, so he expects an easy game.'],
      ['hint that the girl is cheating', 'Nothing connects the rabbit to cheating.'],
      ['explain how the chess clock works', 'The rabbit is only sitting beside the clock.'],
      ['prove that the girl is not interested in chess', 'She plays thoughtfully and watches Theo closely.']] },

    { p: 7, d: 2, q: 'Why was Priya not convinced by the first experiment?', rule: 'She points out that the rooms differed in a second way: sunlight.', o: [
      ['The two rooms differed in sunlight as well as in music', 'With two differences, no one could tell which one caused the extra growth.'],
      ['The class used too many plants', 'She says nothing about the number of plants. More plants usually make a test better.'],
      ['The plants in the silent room did not grow at all', 'They averaged 19 centimeters.'],
      ['The students measured the plants incorrectly', 'She does not question the measurements.']] },
    { p: 7, d: 3, q: 'Taken together, what do the results of the two experiments suggest?', rule: 'Compare both experiments. The taller plants were in the sunny room both times: 24 with music, 23 without.', o: [
      ['Sunlight, not music, probably explains the difference in height', 'The sunny room won both times, whether or not music was playing.'],
      ['Music makes plants grow more slowly', 'The music group was taller the first time. It was shorter only when it was in the darker room.'],
      ['Music and sunlight affect plants equally', 'Moving the music did not move the advantage. Only sunlight did.'],
      ['Bean plants grow best in complete silence', 'In the first experiment, the silent plants were the shorter ones.']] },
    { p: 7, d: 3, q: 'Which change would make the test of music most fair?', rule: 'A fair test changes only one thing, the thing you are testing.', o: [
      ['Give both groups the same light and play music for only one group', 'Then music would be the only difference between the groups.'],
      ['Play music for both groups in rooms with different windows', 'This would test sunlight, not music.'],
      ['Use bean plants in one room and sunflowers in the other', 'This adds a new difference, the kind of plant.'],
      ['Play louder music in the room with more sunlight', 'Light would still be different, so the original problem would remain.']] },
    { p: 7, d: 2, q: 'How is the passage organized?', rule: 'Track the steps: an experiment and a claim, then a doubt, then a better test.', o: [
      ['A claim is made, questioned, and then tested again', 'This matches the student’s announcement, Priya’s doubt, and the repeated experiment.'],
      ['Two unrelated experiments are described', 'The second experiment was designed to check the first.'],
      ['A problem is described, but no one tries to solve it', 'The class repeats the experiment to solve the problem.'],
      ['Events are told from last to first', 'The events are told in the order they happened.']] }
  ];

  /* ---------- multi-step mathematics ----------
     Each template returns the answer by formula and a separate check(v) that tests a value
     against the story itself. Exactly one option may pass check(v). */
  function money(v) { return '$' + (Math.round(v * 100) % 100 ? v.toFixed(2) : v.toLocaleString('en-US')); }
  function eq(a, b) { return Math.abs(a - b) < 1e-6; }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }
  function lcm(a, b) { return a * b / gcd(a, b); }
  var WHO = ['Maya', 'Omar', 'Lucia', 'Dev', 'Hannah', 'Kenji', 'Zoe', 'Andre', 'Farah', 'Ben', 'Noor', 'Elena'];

  var M = {
    ratioDiff: function (r) {
      var a = r.int(2, 5), b = a + r.int(1, 4), k = r.int(6, 14), T = (a + b) * k; if (gcd(a, b) > 1) return null;
      return { s: 'A jar holds only red and blue marbles. The ratio of red marbles to blue marbles is ' + a + ' to ' + b + '. There are ' + T + ' marbles in all. How many more blue marbles than red marbles are there?', ans: (b - a) * k,
        bad: [[b * k, 'This is the number of blue marbles, not the difference.'], [a * k, 'This is the number of red marbles, not the difference.'], [b - a, 'This is the difference in the ratio numbers. Each ratio part stands for ' + k + ' marbles.'], [k, 'This is the size of one part. There are ' + (b - a) + ' extra parts.' ]],
        st: ['The ratio has ' + a + ' + ' + b + ' = ' + (a + b) + ' equal parts, so one part is ' + T + ' ÷ ' + (a + b) + ' = ' + k + ' marbles.', 'Blue has ' + (b - a) + ' more part' + (b - a > 1 ? 's' : '') + ' than red.', (b - a) + ' × ' + k + ' = ' + (b - a) * k + '.'], rule: 'Find the value of one ratio part first.',
        check: function (v) { var red = (T - v) / 2, blue = red + v; return eq(red * b, blue * a); } };
    },
    neededScore: function (r) {
      var n = r.int(4, 5), m = r.int(80, 86), t = m + r.int(1, 2), ans = t * (n + 1) - m * n, w = r.pick(WHO); if (ans > 100) return null;
      return { s: w + ' has taken ' + n + ' science quizzes and has a mean score of ' + m + '. What score must ' + w + ' earn on the next quiz to raise the mean to exactly ' + t + '?', ans: ans, max: 110,
        bad: [[t, 'Scoring ' + t + ' would pull the mean up only part of the way, because the earlier quizzes still average ' + m + '.'], [t + (t - m), 'This makes up the difference for one quiz only. It must be made up for all ' + n + ' earlier quizzes.'], [ans - (t - m), 'This is slightly too low. Check it: the total would not reach ' + t * (n + 1) + '.'], [2 * t - m + n, 'This does not come from comparing the two totals.']],
        st: ['A mean of ' + m + ' on ' + n + ' quizzes means a total of ' + m + ' × ' + n + ' = ' + m * n + ' points.', 'A mean of ' + t + ' on ' + (n + 1) + ' quizzes needs a total of ' + t + ' × ' + (n + 1) + ' = ' + t * (n + 1) + ' points.', t * (n + 1) + ' − ' + m * n + ' = ' + ans + '.'], rule: 'Turn means into totals, then compare the totals.',
        check: function (v) { var s = v; for (var i = 0; i < n; i++) s += m; return eq(s / (n + 1), t); } };
    },
    cutout: function (r) {
      var L = r.int(12, 20), W = r.int(8, 11), a = r.int(3, 5), b = r.int(2, 4), c = r.int(2, 5), A = L * W - a * b, ans = A * c;
      return { s: 'A rectangular patio is ' + L + ' feet long and ' + W + ' feet wide. A rectangular pond measuring ' + a + ' feet by ' + b + ' feet will be left open inside it. Tile costs ' + money(c) + ' per square foot. How much will it cost to tile the patio around the pond?', ans: ans, show: money,
        bad: [[L * W * c, 'This tiles the whole rectangle, including the pond.'], [A, 'This is the area in square feet. It still has to be multiplied by the price.'], [(2 * (L + W) - 2 * (a + b)) * c, 'This uses perimeter instead of area.'], [L * W * c - a * b, 'This subtracts the pond’s area from the cost. Subtract the area before multiplying by the price.']],
        st: ['Area of the whole patio: ' + L + ' × ' + W + ' = ' + L * W + ' square feet.', 'Subtract the pond: ' + a + ' × ' + b + ' = ' + a * b + ', and ' + L * W + ' − ' + a * b + ' = ' + A + ' square feet.', 'Multiply by the price: ' + A + ' × ' + money(c) + ' = ' + money(ans) + '.'], rule: 'Subtract areas first, then multiply by the cost.',
        check: function (v) { var n = 0; for (var i = 0; i < L; i++) for (var j = 0; j < W; j++) if (!(i < a && j < b)) n++; return eq(n * c, v); } };
    },
    betterBuy: function (r) {
      var n1 = r.pick([4, 5, 6, 8]), u1 = r.pick([1.5, 1.75, 2.25, 2.5]), n2 = r.pick([3, 10, 12]), u2 = u1 - r.pick([.25, .5]), N = n1 * n2 / gcd(n1, n2) * r.pick([1, 2]), ans = N * (u1 - u2); if (N < 20 || N > 80 || n1 === n2) return null;
      return { s: 'Store A sells ' + n1 + ' notebooks for ' + money(n1 * u1) + '. Store B sells ' + n2 + ' of the same notebooks for ' + money(n2 * u2) + '. A teacher needs ' + N + ' notebooks. How much money will the teacher save by buying all of them at the less expensive store?', ans: ans, show: money, dec: 2,
        bad: [[u1 - u2, 'This is the savings on one notebook. The teacher needs ' + N + '.'], [Math.abs(n1 * u1 - n2 * u2), 'This compares packs of different sizes, so it is not a fair comparison.'], [N * u2, 'This is the total cost at Store B, not the savings.'], [N * u1, 'This is the total cost at Store A, not the savings.']],
        st: ['Store A: ' + money(n1 * u1) + ' ÷ ' + n1 + ' = ' + money(u1) + ' each. Store B: ' + money(n2 * u2) + ' ÷ ' + n2 + ' = ' + money(u2) + ' each.', 'The savings on each notebook are ' + money(u1) + ' − ' + money(u2) + ' = ' + money(u1 - u2) + '.', N + ' × ' + money(u1 - u2) + ' = ' + money(ans) + '.'], rule: 'Compare unit prices, then multiply by the number needed.',
        check: function (v) { return eq(N / n1 * (n1 * u1) - N / n2 * (n2 * u2), v); } };
    },
    temperature: function (r) {
      var s = r.int(4, 12), d = r.int(2, 4), h = r.int(5, 8), u = r.int(3, 9), ans = s - d * h + u; if (ans >= 0) return null;
      return { s: 'At 6:00 p.m. the temperature was ' + s + '°F. It fell ' + d + ' degrees every hour for the next ' + h + ' hours and then rose ' + u + ' degrees by morning. What was the temperature in the morning?', ans: ans, neg: true, show: function (v) { return fmt(v) + '°F'; },
        bad: [[s - d * h, 'This is the lowest temperature, before it rose ' + u + ' degrees.'], [-ans, 'The size is right, but the temperature is below zero.'], [s - d * h - u, 'This subtracts the ' + u + ' degrees at the end instead of adding them.'], [s - d + u, 'This counts only one hour of falling temperature.']],
        st: ['Total drop: ' + d + ' × ' + h + ' = ' + d * h + ' degrees.', s + ' − ' + d * h + ' = ' + fmt(s - d * h) + '.', 'Then it rose: ' + fmt(s - d * h) + ' + ' + u + ' = ' + fmt(ans) + '.'], rule: 'Follow the changes in order and watch the sign.',
        check: function (v) { var t = s; for (var i = 0; i < h; i++) t -= d; for (i = 0; i < u; i++) t++; return t === v; } };
    },
    discount: function (r) {
      var P = r.pick([40, 60, 80, 120, 140, 160]), p = r.pick([15, 20, 25, 30, 35]), c = r.pick([5, 6, 8, 10]), off = P * p / 100, ans = P - off - c; if (off % 1) return null;
      return { s: 'A jacket costs ' + money(P) + '. It is on sale for ' + p + '% off, and ' + r.pick(WHO) + ' has a coupon for ' + money(c) + ' off the sale price. How much will the jacket cost?', ans: ans, show: money,
        bad: [[P - off, 'This is the sale price before the coupon.'], [P - p - c, 'This subtracts ' + p + ' dollars instead of ' + p + ' percent.'], [off - c, 'This starts from the discount instead of the sale price.'], [off + c, 'This is the total amount saved, not the price.'], [P - off + c, 'This adds the coupon instead of subtracting it.']],
        st: [p + '% of ' + money(P) + ' is ' + money(off) + '.', 'Sale price: ' + money(P) + ' − ' + money(off) + ' = ' + money(P - off) + '.', 'Coupon: ' + money(P - off) + ' − ' + money(c) + ' = ' + money(ans) + '.'], rule: 'Find the percent of the original price, then subtract each discount in order.',
        check: function (v) { return eq((v + c) * 100, P * (100 - p)); } };
    },
    trip: function (r) {
      var a = r.pick([45, 50, 55, 60]), h1 = r.int(2, 3), b = r.pick([30, 40, 35]), h2 = r.int(1, 2), rest = r.pick([1, 2]), T = h1 + h2 + rest, D = a * h1 + b * h2, ans = D / T; if (ans * 2 % 1) return null;
      return { s: 'A family drives ' + h1 + ' hours at ' + a + ' miles per hour, stops for ' + rest + ' hour' + (rest > 1 ? 's' : '') + ', and then drives ' + h2 + ' more hour' + (h2 > 1 ? 's' : '') + ' at ' + b + ' miles per hour. What is their average speed for the entire trip, including the stop?', ans: ans, show: function (v) { return fmt(v) + ' miles per hour'; }, dec: 1,
        bad: [[(a + b) / 2, 'This averages the two speeds. It ignores how long each part lasted and leaves out the stop.'], [Math.round(D / (h1 + h2) * 10) / 10, 'This leaves the stop out of the total time.'], [(a + b) / 3, 'This averages the speeds as if each part, including the stop, lasted the same time.'], [Math.round(a * h1 / T * 10) / 10, 'This leaves out the miles driven after the stop.']],
        st: ['Total distance: ' + a + ' × ' + h1 + ' + ' + b + ' × ' + h2 + ' = ' + D + ' miles.', 'Total time, including the stop: ' + h1 + ' + ' + rest + ' + ' + h2 + ' = ' + T + ' hours.', D + ' ÷ ' + T + ' = ' + fmt(ans) + ' miles per hour.'], pad: function (v) { return 'At this average, ' + T + ' hours would cover ' + fmt(v * T) + ' miles, but the trip is ' + D + ' miles long.'; }, rule: 'Average speed is total distance divided by total time.',
        check: function (v) { return eq(v * (h1 + rest + h2), h1 * a + h2 * b); } };
    },
    remainder: function (r) {
      var f = r.pick([[1, 3], [1, 4], [2, 5], [1, 2]]), g = r.pick([[1, 2], [2, 3], [1, 4], [3, 4], [1, 3]]), k = r.int(2, 6), O = f[1] * g[1] * k * r.pick([1, 2]), R1 = O * (f[1] - f[0]) / f[1], L = R1 * (g[1] - g[0]) / g[1], w = r.pick(WHO); if (L % 1 || R1 % 1 || f.join() === g.join()) return null;
      return { s: w + ' spent ' + f.join('/') + ' of some savings on a book and then spent ' + g.join('/') + ' of what was left on lunch. ' + w + ' has ' + money(L) + ' remaining. How much money did ' + w + ' start with?', ans: O, show: money,
        bad: [[R1, 'This is the amount left after the book, not the starting amount.'], [L * f[1] * g[1], 'This multiplies by both bottom numbers without thinking about which fraction was left.'], [L + R1, 'This adds two amounts that overlap.'], [L * g[1], 'This undoes only one of the two steps.'], [L * f[1], 'This undoes only one of the two steps.']],
        st: ['Work backward. After lunch, ' + (g[1] - g[0]) + '/' + g[1] + ' of the leftover money remained, and that is ' + money(L) + '. So the leftover money was ' + money(R1) + '.', 'After the book, ' + (f[1] - f[0]) + '/' + f[1] + ' of the savings remained, and that is ' + money(R1) + '.', 'The starting amount was ' + money(R1) + ' ÷ ' + (f[1] - f[0]) + ' × ' + f[1] + ' = ' + money(O) + '.'], pad: function (v) { var x = v * (f[1] - f[0]) / f[1]; return 'Check it: starting with ' + money(v) + ', about ' + money(x) + ' would be left after the book and about ' + money(x * (g[1] - g[0]) / g[1]) + ' after lunch, not ' + money(L) + '.'; }, rule: 'The second fraction is a part of what was left, so work backward one step at a time.',
        check: function (v) { var x = v - v * f[0] / f[1]; x -= x * g[0] / g[1]; return eq(x, L); } };
    },
    together: function (r) {
      var p = r.pick([[12, 18], [8, 12], [15, 20], [10, 25], [12, 20], [18, 24], [16, 24], [9, 15]]), l = lcm(p[0], p[1]), H = r.int(4, 6), ans = Math.floor(H * 60 / l) + 1;
      return { s: 'The Red Line bus leaves the station every ' + p[0] + ' minutes, and the Blue Line bus leaves every ' + p[1] + ' minutes. Both leave together at 8:00 a.m. From 8:00 a.m. through ' + (H === 4 ? '12:00 noon' : (H - 4) + ':00 p.m.') + ', how many times do the two buses leave together, counting 8:00 a.m.?', ans: ans,
        bad: [[ans - 1, 'This forgets to count 8:00 a.m. itself.'], [Math.floor(H * 60 / (p[0] * p[1])) + 1, 'This multiplies ' + p[0] + ' × ' + p[1] + ' instead of finding the least common multiple.'], [l, 'This is the number of minutes between shared departures, not how many there are.'], [Math.floor(H * 60 / p[1]) + 1, 'This counts every Blue Line bus, not only the shared departures.']],
        st: ['The buses leave together every ' + l + ' minutes, the least common multiple of ' + p[0] + ' and ' + p[1] + '.', 'The period lasts ' + H + ' hours, or ' + H * 60 + ' minutes. ' + H * 60 + ' ÷ ' + l + ' = ' + fmt(Math.round(H * 60 / l * 100) / 100) + ', so there are ' + (ans - 1) + ' shared departures after 8:00.', 'Add the one at 8:00: ' + (ans - 1) + ' + 1 = ' + ans + '.'], rule: 'Use the least common multiple, then remember to count the starting time.',
        check: function (v) { var n = 0; for (var t = 0; t <= H * 60; t++) if (t % p[0] === 0 && t % p[1] === 0) n++; return n === v; } };
    },
    kits: function (r) {
      var g = r.pick([6, 8, 9, 12, 14, 15]), a = r.int(3, 5), b = r.pick([2, 4, 7]), c = r.pick([5, 7, 8, 9]); if (gcd(gcd(a, b), c) > 1 || new Set([a, b, c]).size < 3) return null;
      return { s: 'A teacher has ' + g * a + ' pencils, ' + g * b + ' erasers, and ' + g * c + ' stickers. The teacher makes the greatest possible number of identical kits, using every item. How many items are in each kit?', ans: a + b + c,
        bad: [[g, 'This is the number of kits, not the number of items in each one.'], [g * (a + b + c), 'This is the total number of items.'], [a + b, 'This leaves out the stickers.'], [Math.round((a + b + c) / 3), 'This averages the numbers of each kind of item instead of adding them.'], [2 * (a + b + c), 'This many items per kit would make only half as many kits, so it is not the greatest number of kits.']],
        st: ['The greatest number of identical kits is the greatest common factor of ' + g * a + ', ' + g * b + ', and ' + g * c + ', which is ' + g + '.', 'Each kit gets ' + g * a + ' ÷ ' + g + ' = ' + a + ' pencils, ' + g * b + ' ÷ ' + g + ' = ' + b + ' erasers, and ' + g * c + ' ÷ ' + g + ' = ' + c + ' stickers.', a + ' + ' + b + ' + ' + c + ' = ' + (a + b + c) + ' items.'], rule: 'The greatest common factor gives the number of kits. Then answer the question that was asked.',
        check: function (v) { var A = g * a, B = g * b, C = g * c, best = 1; for (var i = 1; i <= A; i++) if (A % i + B % i + C % i === 0) best = i; return eq((A + B + C) / best, v); } };
    },
    plans: function (r) {
      var x = r.int(6, 14), a = r.int(3, 6), b = a + r.int(2, 5), f = r.int(1, 3) * 5, F = f + (b - a) * x; if (F > 90) return null;
      return { s: 'Gym A charges a ' + money(F) + ' sign-up fee plus ' + money(a) + ' per visit. Gym B charges a ' + money(f) + ' sign-up fee plus ' + money(b) + ' per visit. After how many visits will the total cost be the same at both gyms?', ans: x,
        bad: [[Math.round(F / (b - a)), 'This ignores Gym B’s sign-up fee.'], [Math.round((F - f) / b), 'This divides by Gym B’s price per visit instead of the difference between the prices.'], [F - f, 'This is the difference between the fees in dollars, not a number of visits.'], [Math.round((F + f) / (b - a)), 'This adds the sign-up fees instead of finding the difference.'], [x + 1, 'After ' + (x + 1) + ' visits, Gym B has already become more expensive.']],
        st: ['Gym A starts ' + money(F) + ' − ' + money(f) + ' = ' + money(F - f) + ' higher.', 'At each visit, Gym B costs ' + money(b) + ' − ' + money(a) + ' = ' + money(b - a) + ' more, so it catches up by ' + money(b - a) + ' each time.', (F - f) + ' ÷ ' + (b - a) + ' = ' + x + ' visits. Check: ' + money(F + a * x) + ' at each gym.'], rule: 'Divide the starting difference by how much it shrinks each time.',
        check: function (v) { return eq(F + a * v, f + b * v); } };
    },
    increase: function (r) {
      var p = r.pick([10, 20, 25, 40, 50]), O = r.pick([40, 60, 80, 120, 160, 200, 240]), N = O * (100 + p) / 100; if (N % 1) return null;
      return { s: 'After a ' + p + '% increase, a club has ' + N + ' members. How many members did the club have before the increase?', ans: O,
        bad: [[N - N * p / 100, 'This takes ' + p + '% of the new number. The increase was ' + p + '% of the old number.'], [N - p, 'This subtracts ' + p + ' members instead of undoing a ' + p + '% increase.'], [N * p / 100, 'This is ' + p + '% of the new number, not the original number.'], [N * (100 + p) / 100, 'This increases the number a second time instead of working backward.']].filter(function (z) { return z[0] % 1 === 0; }),
        st: ['The new number is ' + (100 + p) + '% of the original number.', 'So ' + (100 + p) + '% of the original is ' + N + ', and 1% of it is ' + N + ' ÷ ' + (100 + p) + ' = ' + fmt(N / (100 + p)) + '.', '100% is ' + fmt(N / (100 + p)) + ' × 100 = ' + O + '. Check: ' + p + '% of ' + O + ' is ' + O * p / 100 + ', and ' + O + ' + ' + O * p / 100 + ' = ' + N + '.'], pad: function (v) { return 'Check it: ' + p + '% of ' + fmt(v) + ' is ' + fmt(v * p / 100) + ', and ' + fmt(v) + ' + ' + fmt(v * p / 100) + ' = ' + fmt(v + v * p / 100) + ', not ' + N + '.'; }, rule: 'A percent increase is a percent of the original amount, so divide to go backward.',
        check: function (v) { return eq(v + v * p / 100, N); } };
    },
    ratioChange: function (r) {
      var a = r.int(2, 5), b = r.int(2, 5), k = r.int(4, 9), B = a * k, G = b * k, add = r.int(3, 12); if (gcd(a, b) > 1) return null; var g = gcd(B, G + add), c = B / g, d = (G + add) / g; if (c > 7 || d > 9 || (c === a && d === b)) return null;
      return { s: 'In a robotics club, the ratio of sixth graders to seventh graders is ' + a + ' to ' + b + '. After ' + add + ' more seventh graders join, the ratio becomes ' + c + ' to ' + d + '. How many sixth graders are in the club?', ans: B,
        bad: [[G, 'This is the number of seventh graders before the new members joined.'], [G + add, 'This is the number of seventh graders after the new members joined.'], [k, 'This is the size of one part of the first ratio.'], [B + G, 'This is the total number of members before anyone joined.']],
        st: ['The number of sixth graders does not change, so it must be a multiple of both ' + a + ' and ' + c + '.', 'Test multiples. With ' + B + ' sixth graders, there were ' + G + ' seventh graders at first (' + a + ' to ' + b + ').', 'After ' + add + ' join, there are ' + (G + add) + ', and ' + B + ' to ' + (G + add) + ' simplifies to ' + c + ' to ' + d + '. That matches.'], rule: 'Look for the amount that stays the same in both ratios.',
        check: function (v) { return eq((v * b / a + add) * c, v * d); } };
    },
    machines: function (r) {
      var a = r.pick([12, 15, 18, 20, 24]), ta = r.pick([3, 4, 5, 6]), b = r.pick([10, 14, 16, 21, 28, 30]), tb = r.pick([2, 5, 7]), ra = a / ta, rb = b / tb, t = r.int(9, 20); if (ra % 1 || rb % 1 || ra === rb || ra < 2) return null; var N = (ra + rb) * t;
      return { s: 'Machine A fills ' + a + ' bottles every ' + ta + ' minutes. Machine B fills ' + b + ' bottles every ' + tb + ' minutes. Working together, how many minutes will they need to fill ' + N + ' bottles?', ans: t, show: function (v) { return fmt(v) + ' minutes'; },
        bad: [[N / ra, 'This is how long Machine A would take alone.'], [N / rb, 'This is how long Machine B would take alone.'], [Math.round(N / (a + b)), 'This adds the bottles without noticing that the machines are timed over different numbers of minutes.'], [Math.round(N / (a + b) * (ta + tb)), 'This adds the times as well as the bottles, but the machines run at the same time.'], [2 * t, 'This averages the two rates instead of adding them.']].filter(function (z) { return z[0] % 1 === 0; }),
        st: ['Machine A fills ' + a + ' ÷ ' + ta + ' = ' + ra + ' bottles per minute. Machine B fills ' + b + ' ÷ ' + tb + ' = ' + rb + ' per minute.', 'Together they fill ' + ra + ' + ' + rb + ' = ' + (ra + rb) + ' bottles per minute.', N + ' ÷ ' + (ra + rb) + ' = ' + t + ' minutes.'], rule: 'Change each rate to “per minute” before adding.',
        check: function (v) { return eq(a / ta * v + b / tb * v, N); } };
    },
    tank: function (r) {
      var l = r.int(4, 8) * 10, w = r.pick([20, 25, 30]), h = r.pick([20, 30, 40]), f = r.pick([[3, 4], [1, 2], [4, 5], [2, 5]]), q = r.pick([500, 1000, 1500, 2000]), V = l * w * h, ans = V * f[0] / f[1] / q; if (ans % 1 || ans < 5) return null;
      return { s: 'An empty fish tank is ' + l + ' centimeters long, ' + w + ' centimeters wide, and ' + h + ' centimeters tall. Water flows in at ' + q.toLocaleString('en-US') + ' cubic centimeters per minute. How many minutes will it take to fill the tank to ' + f.join('/') + ' of its height?', ans: ans, show: function (v) { return fmt(v) + ' minutes'; },
        bad: [[V / q, 'This is the time needed to fill the whole tank.'], [V / q * (f[1] - f[0]) / f[1], 'This is the time for the part of the tank that stays empty.'], [V / q * f[1] / f[0], 'This divides by ' + f.join('/') + ' instead of multiplying.'], [V / q / f[1], 'This is the time for only 1/' + f[1] + ' of the tank.']].filter(function (z) { return z[0] % 1 === 0; }),
        st: ['Volume of the tank: ' + l + ' × ' + w + ' × ' + h + ' = ' + V.toLocaleString('en-US') + ' cubic centimeters.', f.join('/') + ' of that is ' + (V * f[0] / f[1]).toLocaleString('en-US') + ' cubic centimeters.', (V * f[0] / f[1]).toLocaleString('en-US') + ' ÷ ' + q.toLocaleString('en-US') + ' = ' + ans + ' minutes.'], pad: function (v) { return 'In ' + fmt(v) + ' minutes, ' + (v * q).toLocaleString('en-US') + ' cubic centimeters would flow in, but ' + (V * f[0] / f[1]).toLocaleString('en-US') + ' are needed.'; }, rule: 'Find the volume you need, then divide by the rate.',
        check: function (v) { return eq(v * q / (l * w), h * f[0] / f[1]); } };
    },
    removed: function (r) {
      var n = r.int(5, 7), m = r.int(14, 30), k = r.pick([-3, -2, -1, 1, 2, 3]), ans = n * m - (n - 1) * (m + k); if (ans < 3) return null;
      return { s: 'The mean of ' + n + ' numbers is ' + m + '. When one number is removed, the mean of the remaining ' + (n - 1) + ' numbers is ' + (m + k) + '. What number was removed?', ans: ans,
        bad: [[m, 'Removing a number equal to the mean would leave the mean unchanged.'], [n * m - n * (m + k), 'This uses ' + n + ' numbers in both totals. After one is removed, only ' + (n - 1) + ' are left.'], [Math.abs(k), 'This is how much the mean changed.'], [m - k, 'This moves the mean by the same amount in the other direction, but it ignores how many numbers there are.'], [m + k, 'This is the new mean, not the number removed.']],
        st: ['Total at first: ' + n + ' × ' + m + ' = ' + n * m + '.', 'Total after removing one: ' + (n - 1) + ' × ' + (m + k) + ' = ' + (n - 1) * (m + k) + '.', 'The number removed is the difference: ' + n * m + ' − ' + (n - 1) * (m + k) + ' = ' + ans + '.'], rule: 'Compare totals, not means.',
        check: function (v) { return eq((n * m - v) / (n - 1), m + k); } };
    },
    angles: function (r) {
      var p = r.pick([[2, 3, 4], [1, 2, 3], [3, 4, 5], [2, 3, 5], [1, 3, 5], [1, 4, 5], [4, 5, 6], [2, 3, 7], [3, 5, 7]]), S = p[0] + p[1] + p[2], u = 180 / S;
      return { s: 'The three angles of a triangle are in the ratio ' + p.join(' : ') + '. How many degrees greater is the largest angle than the smallest angle?', ans: (p[2] - p[0]) * u, show: function (v) { return fmt(v) + '°'; },
        bad: [[p[2] * u, 'This is the largest angle, not the difference.'], [p[0] * u, 'This is the smallest angle, not the difference.'], [(p[2] - p[1]) * u, 'This compares the largest angle with the middle one.'], [(p[2] - p[0]) * 360 / S, 'This uses 360 degrees. The angles of a triangle add up to 180 degrees.'], [u, 'This is the size of one ratio part.']],
        st: ['The angles of a triangle add up to 180°. The ratio has ' + p.join(' + ') + ' = ' + S + ' parts, so one part is 180° ÷ ' + S + ' = ' + u + '°.', 'The largest and smallest angles differ by ' + p[2] + ' − ' + p[0] + ' = ' + (p[2] - p[0]) + ' parts.', (p[2] - p[0]) + ' × ' + u + '° = ' + (p[2] - p[0]) * u + '°.'], pad: function (v) { return 'One ratio part is ' + u + '°, and the angles differ by exactly ' + (p[2] - p[0]) + ' parts, which is ' + (p[2] - p[0]) * u + '°.'; }, rule: 'Divide 180° into equal ratio parts.',
        check: function (v) { var x = v / (p[2] - p[0]); return eq(x * p[0] + x * p[1] + x * p[2], 180); } };
    },
    medianMean: function (r) {
      var v = [], i; for (i = 0; i < 7; i++) v.push(r.int(2, 24)); var o = v.slice().sort(function (a, b) { return a - b; }), sum = v.reduce(function (a, b) { return a + b; }, 0), mean = sum / 7, med = o[3], ans = Math.abs(mean - med); if (sum % 7 || ans < 1 || v[3] === med) return null;
      var D = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      return { s: 'The table shows how many pages a student read each day. What is the difference between the mean and the median of the data?', extra: '<div class="tbl"><table><tr><th>Day</th>' + D.map(function (d) { return '<th>' + d + '</th>'; }).join('') + '</tr><tr><th>Pages</th>' + v.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr></table></div>', ans: ans,
        bad: [[Math.abs(mean - v[3]), 'This uses the middle day in the table (Thursday). The numbers must be put in order before you find the median.'], [mean, 'This is the mean, not the difference.'], [med, 'This is the median, not the difference.'], [o[6] - o[0], 'This is the range.']],
        st: ['Mean: the total is ' + sum + ', and ' + sum + ' ÷ 7 = ' + mean + '.', 'Median: in order, the numbers are ' + o.join(', ') + '. The middle one is ' + med + '.', 'Difference: ' + Math.max(mean, med) + ' − ' + Math.min(mean, med) + ' = ' + ans + '.'], rule: 'Put the data in order before you find the median.',
        check: function (z) { var below = v.slice().sort(function (a, b) { return b - a; })[3]; return eq(Math.abs(sum / 7 - below), z); } };
    },
    coordinates: function (r) {
      var x1 = -r.int(2, 7), x2 = r.int(1, 7), y1 = -r.int(2, 6), y2 = r.int(1, 6), W = x2 - x1, H = y2 - y1;
      return { s: 'Three corners of a rectangle are at (' + fmt(x1) + ', ' + fmt(y1) + '), (' + fmt(x2) + ', ' + fmt(y1) + '), and (' + fmt(x2) + ', ' + fmt(y2) + ') on a coordinate plane. What is the area of the rectangle in square units?', ans: W * H,
        bad: [[2 * (W + H), 'This is the perimeter.'], [Math.abs((x2 + x1) * (y2 + y1)), 'This ignores the negative signs when finding the side lengths. Going from ' + fmt(x1) + ' to ' + x2 + ' crosses zero.'], [x2 * y2, 'This uses only one corner. The rectangle also extends below and to the left of zero.'], [W + H, 'This adds the length and width instead of multiplying.'], [W * y2, 'The height must be measured from ' + fmt(y1) + ' up to ' + y2 + ', not from zero.']],
        st: ['Width: from ' + fmt(x1) + ' to ' + x2 + ' is ' + -x1 + ' + ' + x2 + ' = ' + W + ' units.', 'Height: from ' + fmt(y1) + ' to ' + y2 + ' is ' + -y1 + ' + ' + y2 + ' = ' + H + ' units.', 'Area: ' + W + ' × ' + H + ' = ' + W * H + ' square units.'], rule: 'Across zero, add the distances on each side.',
        check: function (v) { var n = 0; for (var i = x1; i < x2; i++) for (var j = y1; j < y2; j++) n++; return n === v; } };
    }
  };
  var LV = { 1: ['ratioDiff', 'neededScore', 'cutout', 'betterBuy', 'temperature', 'discount'], 2: ['discount', 'trip', 'together', 'kits', 'plans', 'coordinates', 'angles', 'medianMean', 'betterBuy', 'neededScore'], 3: ['remainder', 'increase', 'ratioChange', 'machines', 'tank', 'removed', 'trip', 'plans', 'medianMean'] };

  /* concept behind each template, and the templates used for Grade 5 (Level 11) */
  var CON = { ratioDiff: 'ratio', ratioChange: 'ratio', neededScore: 'mean', removed: 'mean', medianMean: 'mean', cutout: 'area', coordinates: 'area', boxfill: 'area', betterBuy: 'rate', trip: 'rate', together: 'rate', machines: 'rate', tank: 'rate', discount: 'percent', increase: 'percent', remainder: 'fraction', fracgroup: 'fraction', fracsum: 'fraction', kits: 'factor', plans: 'equal', temperature: 'negative', angles: 'angle', pattern5: 'pattern', change: 'multi', buses: 'multi', convert: 'multi', schedule5: 'multi' };
  var LV5 = { 1: ['change', 'buses', 'pattern5', 'boxfill'], 2: ['change', 'buses', 'pattern5', 'boxfill', 'convert', 'fracgroup', 'schedule5', 'cutout'], 3: ['convert', 'fracgroup', 'fracsum', 'schedule5', 'fracsum'] };
  GB.types.ma.gen = function (r, d, l) {
    var name = r.pick((l === 11 ? LV5 : LV)[d]), m = (l === 11 && GB.MA5[name] || M[name])(r); if (!m || !isFinite(m.ans)) return null;
    var show = m.show || fmt;
    var opts = U.numOpts(r, m.ans, m.bad, { count: 4, show: show, neg: m.neg, dec: m.dec, max: m.max, right: 'It answers the question that was asked, and it checks out against every fact in the problem.', step: m.step || (m.dec === 2 ? 1.5 : null), nozero: true, pad: m.pad || function (v) { return show(v) + ' does not fit the facts in the problem. Work through the steps and compare your totals.'; } });
    return { prompt: 'Solve the problem. Choose the best answer.', stem: '<p class="ask-line">' + GB.esc(m.s) + '</p>' + (m.extra || ''), sig: 'ma' + name + '|' + m.s + (m.extra || ''), tpl: name, con: CON[name], opts: opts, rule: m.rule, steps: m.st,
      verify: function () { var g = opts.filter(function (o) { return m.check(o.v); }); return g.length === 1 && g[0].ok ? '' : 'story accepts ' + g.length + ' options'; } };
  };
})();
