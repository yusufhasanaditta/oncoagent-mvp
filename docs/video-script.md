# OncoAgent: 3-minute video script (Aethermind 2026, Round 1)

Upload as a public or unlisted YouTube video, at most 3:00. Speak about 140 words per minute. **[Screen]** is what to show; the quoted lines are what to say. Record the screen from the static mockup (oncoagent-mvp.vercel.app) and the deck PDF.

Rule 7.2: if you use an AI voice or AI-made visuals, put a visible "AI-generated" label on screen and list the tool in README.md.

---

## 0:00 – 0:30 · Introduction (about 70 words)

**[Screen]** Deck slide 1: logo, then the three numbers.

> "We are Team DatourX, and this is OncoAgent.
> Bangladesh had about 167,000 new cancer cases in 2022, and it has about 22 medical oncologists. That is roughly 7,600 new patients for each one.
> For every complex case, a doctor has to read a long genetic report, check guidelines, drug interactions, trials and doses by hand. That takes 20 to 30 minutes per patient. There are not enough specialist hours to give every patient that care."

## 0:30 – 2:25 · How it works and the technology (about 270 words)

**[Screen 0:30]** Mockup: Patient queue.

> "OncoAgent is decision support for oncologists. The doctor opens the queue and sees which patients need attention: progression, a stale lab, a new interacting drug."

**[Screen 0:45]** Open Case P-001. Show the record, then press "Run 9 agents".

> "Here is a fictional patient whose lung cancer is growing on her targeted drug. The doctor pastes the de-identified report. The AI only sees an ID and an age band, never a name.
> One click runs nine agents. Seven are specialists written as tested code: tumour response by RECIST, mutation evidence from the CIViC database, missing tests, guideline options, drug interactions, recruiting trials from ClinicalTrials.gov, and dose calculators."

**[Screen 1:15]** Deck slide 4: architecture table.

> "Only one step uses a language model, Claude. It writes the tumour-board summary and the cards, and it may cite only evidence the other agents found. Then a ninth agent, the safety-critic, checks every claim. It flags an invented trial number, a dose the model wrote itself, or a drug in the wrong treatment line.
> Our rule: the AI writes language, never numbers. Doses come from the calculator, trial IDs from the registry."

**[Screen 1:45]** Mockup: Recommendation cards. Click Approve on card 1, Modify on card 2 and type a reason.

> "The doctor gets recommendation cards. Each card shows the proposal, the patient facts behind it, the evidence, the confidence, and what would change the advice. The doctor approves, modifies or rejects, and must give a reason for a change."

**[Screen 2:05]** Mockup: Audit log, then Tumour-board report.

> "Every decision goes into a hash-chained audit log, so nobody can quietly change it later. The result is a one-page tumour-board report.
> We build it with Next.js, TypeScript, PostgreSQL and the Claude API, deployed on Vercel. AI proposes. The doctor decides."

## 2:25 – 2:45 · UN goal (about 45 words)

**[Screen]** Deck slide 7, top half.

> "OncoAgent targets SDG 3.4, cutting early deaths from cancer and other non-communicable diseases, and 3.c, the health workforce. We will measure the share of patients who get guideline-complete testing, and cut case prep from about 25 minutes to under 10."

## 2:45 – 3:00 · Future plan (about 35 words)

**[Screen]** Deck slide 7, timeline, then slide 6 revenue box.

> "We launch with a silent pilot in Dhaka cancer hospitals, then a paid hospital plan and a per-case option for clinics. Next come breast and colorectal cancer, the districts, and South Asia. Thank you."

---

## Recording checklist

- Total length under 3:00. Check each section against its time window.
- Keep "fictional patient" visible (the mockup banner already shows it).
- Do not show the old login-protected demo; use only the public static mockup.
- Export 1080p, upload as unlisted, check the link opens in a private window.
