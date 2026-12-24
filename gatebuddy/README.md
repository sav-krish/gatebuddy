# GateBuddy – GATE Test Prep

A static practice site for the CogAT®, Levels 11 and 12 (usually Grades 5 and 6), with a Prosper ISD parent guide for 2026–2027. It is plain HTML, CSS, and JavaScript. There is nothing to install or build.

## Put it online with GitHub Pages

1. **Unzip `gatebuddy.zip` on your computer.** GitHub does not unzip uploads, so do not upload the zip itself.
2. On GitHub, select **+**, then **New repository**. Name it `gatebuddy`, choose **Public**, and select **Create repository**.
3. On the empty repository page, select **uploading an existing file**.
4. Open the unzipped `gatebuddy` folder, select **everything inside it**, and drag it onto the page. `index.html` must be at the top level of the repository, not inside another folder.
5. Select **Commit changes**.
6. Go to **Settings**, then **Pages**. Under **Build and deployment**, choose **Deploy from a branch**, the `main` branch, and the `/ (root)` folder. Select **Save**.
7. Wait a minute or two and reload the Pages screen. Your address appears at the top, usually `https://YOUR-USERNAME.github.io/gatebuddy/`.

To try it first, open `index.html` in a browser. If results do not carry between pages that way, use the online version, since some browsers limit storage for files opened from disk.

### Updating a site that is already online

Open the repository on GitHub, select **Add file**, then **Upload files**, and drag in everything inside the new `gatebuddy` folder. Files with the same name are replaced. Select **Commit changes** and wait a minute or two. Results saved in the browser are kept. If a page looks old, reload it with Ctrl+Shift+R (Cmd+Shift+R on a Mac).

If you see a 404 page, check that `index.html` is at the top level of the repository.

## Privacy

A GitHub Pages site is public. Do not add a child's name, student ID, or score report to these files. Practice results are not sent anywhere: they stay in the browser on each device. Use **Connect a device** to copy them to another one.

## The schedule and the revenge test

Open **Practice**, then **Create a schedule**. Choose Level 11 or 12, the exam length, and the practice days. The steps are practice exam 1, revenge test 1, practice exam 2, and revenge test 2. They open in order.

A revenge test uses new questions on exactly the concepts missed in the exam. Each question has its own clock: 25 to 37 seconds for the nine CogAT® question types, 90 seconds for math, and 150 seconds for reading, which includes the passage. **Extra time** doubles these. A concept is beaten when its new questions are answered correctly in time. A concept missed three times moves to the next round.

## What is in the folder

| File | What it does |
|---|---|
| `index.html`, `what-is-cogat.html`, `why.html`, `plans.html`, `account.html` | Main pages |
| `practice/index.html` | Practice portal |
| `resources/` | Parent resources and the Prosper ISD guide |
| `css/styles.css` | All styling. Brand colors are at the top |
| `js/figures.js` | Draws the figures as SVG |
| `js/questions.js` | Creates and checks number and figure questions |
| `js/sentence-builder.js` | Writes new sentence questions |
| `js/passage-builder.js` | Writes new reading passages and their questions |
| `js/tools.js` | Questions on demand, skills map, worksheets |
| `js/bank-verbal.js` | Older written verbal questions, kept so that saved results can be shown |
| `js/verbal-builder.js` | Builds new analogies and classification questions |
| `js/bank-more.js` | Older written questions, Grade 5 math, and the concept list |
| `js/plan.js` | Schedule and revenge test |
| `js/bank-achievement.js` | Math problems, and older written passages |
| `js/practice-engine.js` | Timer, question screens, results |
| `js/app.js` | Menu, saved results, nicknames, transfer codes |

## Keeping it current

The Prosper ISD dates are for 2026–2027 and were checked on December 24, 2026. They appear in `resources/prosper-isd.html`, `resources/index.html`, and `index.html`. The colored status labels use the `data-from` and `data-to` dates beside them.

If you change a question generator or reorder a question bank, older saved results may show a note in place of a question. Scores are kept. Do not add to or reorder the word lists in the builder files if you want old results to stay readable.

## Independence

GateBuddy is not affiliated with, endorsed by, or sponsored by Riverside Insights or Prosper ISD. CogAT® is a registered trademark of Riverside Insights. All questions are original.
