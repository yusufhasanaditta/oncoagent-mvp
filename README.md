# OncoAgent

**AI decision support that prepares every cancer case for the oncologist: cited evidence, safe doses, matched trials. AI proposes. The doctor decides.**

Team DatourX · Aethermind 2026 National Innovation Challenge (BRAC University Computer Club) · Category 2.2 Medical and Healthcare · SDG targets 3.4 and 3.c

| Round 1 material | Link |
|---|---|
| Static frontend mockup | https://oncoagent-mvp.vercel.app |
| Pitch deck (7 slides) | [docs/OncoAgent-Pitch-Deck.pdf](docs/OncoAgent-Pitch-Deck.pdf) · source [docs/deck.html](docs/deck.html) |
| Video script | [docs/video-script.md](docs/video-script.md) |

> [!IMPORTANT]
> **Round 1 contains only a static frontend mockup and documentation**, as rule 3.2 requires. There is no backend, database, API integration or AI code in this repository yet; that work starts in the build window on 11 December 2026. The mockup uses fixed, fictional data. The "Run 9 agents" button plays a timed animation; nothing is sent anywhere. OncoAgent is not a medical device, and every patient shown is fictional.

## The problem

Bangladesh recorded about 167,256 new cancer cases in 2022 (GLOBOCAN 2022) and has about 22 medical oncologists (Financial Express, Feb 2026): roughly 7,600 new patients per medical oncologist. Preparing one complex case by hand (molecular report, guidelines, drug interactions, trials, doses) takes 20–30 minutes. Specialist time, not knowledge, is the bottleneck.

## The core user flow (shown in the mockup)

1. **Patient queue**: new reports and red flags per patient.
2. **Case**: de-identified record (pseudonymous ID and age band only); run nine agents.
3. **Recommendation cards**: proposal, patient facts, evidence IDs, confidence, uncertainty; approve, modify or reject (reason required).
4. **Audit log**: each decision is chained with SHA-256 (computed in the browser in the mockup).
5. **Tumour-board report**: one printable page.

## Planned architecture (built 11–20 December)

| # | Agent | Job | Built with |
|---|---|---|---|
| 1 | Sentinel | RECIST 1.1 response, red flags | code |
| 2 | Genomic-interpreter | Driver and resistance calls | CIViC API |
| 3 | Test-advisor | Missing guideline biomarkers | code |
| 4 | Guideline | Ranked options from a versioned knowledge pack | curated knowledge base |
| 5 | Pharmacology-safety | Drug–drug interactions | label rules |
| 6 | Trial-matcher | Recruiting trials | ClinicalTrials.gov API v2 |
| 7 | Dose-optimizer | Mosteller BSA, Cockcroft–Gault CrCl, Calvert carboplatin | unit-tested calculators |
| 8 | Synthesis | Tumour-board pre-read and cards, citing only given evidence | Claude API (language model) |
| 9 | Safety-critic | Flags invented trials, model-written doses, wrong-line drugs | code |

The language model writes language, never numbers: doses come from calculators and trial IDs from the registry.

Planned stack: Next.js, TypeScript, PostgreSQL, Anthropic Claude API, CIViC and ClinicalTrials.gov APIs, Vercel.

## Run the mockup locally

It is plain HTML, CSS and JavaScript. Open `index.html` in a browser, or serve the folder with any static server.

## AI and third-party tools used (rule 7.2)

- **Claude Code (Anthropic)** helped write the mockup code, the pitch deck layout, the video script and this README.
- **Microsoft Edge TTS (edge-tts, AI voice)** made the narration of the video pitch; the video is labelled "AI voice" on screen for its whole length. The video was built with **HyperFrames** (HTML motion graphics rendered to MP4) and FFmpeg, using screen captures of this mockup.
- **Music and sound effects** in the video: "Masking the Masters" by Eugenio Mininni and whoosh/impact effects from **Mixkit** (Mixkit free licence).
- **Data in the mockup** is fictional and was written for this demo.
- **3D protein structures** (PDB 1M17, 6OIM, 2XP2) come from the RCSB Protein Data Bank (CC0) and are bundled in `assets/pdb`; they are drawn with the **Mol\*** viewer (MIT licence), loaded from jsDelivr.
- **Statistics** in the deck come from GLOBOCAN 2022 (IARC), Financial Express (Feb 2026), the American Cancer Society (2026), ASCO JCO Oncology Practice (2025), JAMA Network Open (2025), and a Roche/Northside Hospital pilot summary (2025). Sources are named next to each figure.
- **Planned external APIs** (from 11 December): Anthropic Claude API, CIViC, ClinicalTrials.gov API v2.
- Hosting: Vercel.

## Licence

MIT. See [LICENSE](LICENSE).
