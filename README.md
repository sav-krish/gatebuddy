# GateBuddy

A personal CogAT® practice site, Levels 11 and 12. Plain HTML, CSS, and JavaScript, with nothing to install or build.

## Put it online with GitHub Pages

1. Unzip `gatebuddy.zip` on your computer. GitHub does not unzip uploads.
2. Open the repository on GitHub and select **Add file**, then **Upload files**.
3. Drag in everything from the unzipped folder: `index.html` and the folders `assets`, `css`, `js`, `practice`, and `resources`. `index.html` has to be at the top level of the repository, not inside another folder.
4. Select **Commit changes**.
5. The first time only: go to **Settings**, then **Pages**, choose **Deploy from a branch**, `main`, and `/ (root)`, and select **Save**.
6. Wait a minute or two, then reload the site with Ctrl+Shift+R (Cmd+Shift+R on a Mac).

**Coming from an earlier version?** Uploading does not delete old files. Delete these from the repository, because the site no longer uses them: `plans.html`, `why.html`, `account.html`, and `resources/index.html`. Results already saved in the browser are kept.

You can also open `index.html` straight from the folder, without putting it online.

## How practice works

| | Feedback | Written explanation after a miss |
|---|---|---|
| Practice on demand | After each question | Yes, at least 15 words |
| Daily practice in the schedule | After each question | Yes, at least 15 words |
| One question type, set to Practice | After each question | Yes, at least 15 words |
| Practice test, or one question type set to Test | Detailed results at the end | No |
| Revenge test | After each question, clock stopped | No |

Every missed question is listed under **Missed questions**, with the answer chosen, the correct answer, the explanation, and what was written about it.

The 15 words are set by `NEED` near the top of `js/practice-engine.js`.

## Privacy

A GitHub Pages site is public. Do not add a child's name, student ID, or score report to these files. Results are not sent anywhere: they stay in the browser on each device. Use **Backup** at the bottom of the page to copy them to another one.

## Files

| File | What it does |
|---|---|
| `index.html` | The practice site |
| `practice/index.html` | Sends the old address to `index.html` |
| `what-is-cogat.html`, `resources/prosper-isd.html` | About the test, and Prosper ISD dates for 2026–2027 (checked December 24, 2026) |
| `css/styles.css` | All styling |
| `js/questions.js`, `js/figures.js` | Number and figure questions |
| `js/verbal-builder.js`, `js/sentence-builder.js`, `js/passage-builder.js` | Word, sentence, and reading questions |
| `js/word-meanings.js` | What each word means, shown in explanations |
| `videos/`, `js/lessons.js`, `js/lesson-data.js` | The 12 video lessons, their pages, and their chapters and text. The voice is made by the computer with Kokoro (Apache 2.0 license) and the handwriting font is Patrick Hand (OFL) |
| `js/bank-achievement.js`, `js/bank-more.js`, `js/bank-verbal.js` | Math questions, the skill list, and older questions kept so that saved results can still be shown |
| `js/practice-engine.js` | Question screens, written explanations, timer, tests, results |
| `js/plan.js` | Schedule, daily practice, revenge tests |
| `js/tools.js` | On demand, missed questions, skills, worksheets, backup |
| `js/app.js` | Menu, saved results, text size |

Changing a question generator, or adding to or reordering its word lists, can make older saved questions impossible to show again. Their scores are kept.
