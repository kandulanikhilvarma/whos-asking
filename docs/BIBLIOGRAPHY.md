# Bibliography

45 sources. The notes are ours. For papers they rest on the abstract unless they say otherwise.

Made by `node scripts/bibliography.mjs` from [`content/sources.json`](../content/sources.json). Edit that file, not this one.

## Spotting a scam call

- [Vishing-Tactics-Bench: Forecasting Exploitation Trajectories in Voice Phishing Calls](https://arxiv.org/abs/2609.07151). Jeongmin Lee and 3 others, 2026-09. A call moves through recognisable tactics, and the path they take says where it is heading.
- [TeleAntiFraud 2.0: A Refreshable, Profile-Grounded, and Audio-Based Benchmark for Telecom Fraud Detection](https://arxiv.org/abs/2609.18748). Huiyuan Liu and 13 others, 2026-09. Perfect scores fell to between 0.65 and 0.68 when the genuine calls resembled scams.
- [A Corpus of Real Scam- and Spam-Call Conversations from an Active Voice-Agent Honeypot](https://arxiv.org/abs/2609.29528). Ethan Traister and 9 others, 2026-08. 10,015 real scam and spam calls. Detectors trained on made-up calls lost most of their precision on these.
- [Incremental Risk Assessment of Progressive Elder Financial Scams via Instruction-Tuned Small Language Models](https://arxiv.org/abs/2609.00005). Parviz Ghafariasl and 3 others, 2026-07. Small models can score a slow-building scam against an older person step by step.
- [Measuring and Evaluating the Performance of Generative AI Models for Scam Detection](https://arxiv.org/abs/2607.17353). Cem Topcuoglu and 7 others, 2026-07. Compares general language models at spotting scams.
- [Before the Warning Comes Too Late: Incremental Phone-Scam Detection from Speech](https://arxiv.org/abs/2609.20223). Khang Nhat Hoang Vo and 3 others, 2026-07. Risk can be scored as a call unfolds, but the early part of a call is the hard part.
- [The Anatomy of Scam Scenarios: Large-Scale Characterization and Conversation-Aware Detection](https://arxiv.org/abs/2606.16052). Shang Ma and 5 others, 2026-06. Maps how scam conversations are built, on a large scale.
- [PreScam: A Benchmark for Predicting Scam Progression from Early Conversations](https://arxiv.org/abs/2605.12243). Weixiang Sun and 7 others, 2026-05. Tests whether the next step of a scam can be predicted from how it starts.
- [SCRIPTMIND: Crime Script Inference and Cognitive Evaluation for LLM-based Social Engineering Scam Detection System](https://arxiv.org/abs/2601.13581). Heedou Kim and 3 others, 2026-01. Treats a scam as a script with stages, and checks how people reason about it.

## Fake voices

- [RealComm: Benchmarking and Adapting Audio Deepfake Detection over Real Communication Channels](https://arxiv.org/abs/2610.27459). Li Wang and 11 others, 2026-10. Compares detectors on clean audio with the same words sent through real mobile calls.
- [ML-ITW: A Multilingual in-the-wild Benchmark for Speech Deepfake Detection](https://arxiv.org/abs/2603.05852). Daixian Li and 6 others, 2026-03. Tests fake-voice detectors on recordings found in the wild, in several languages.
- [Can You Tell It's AI? Human Perception of Synthetic Voices in Vishing Scenarios](https://arxiv.org/abs/2602.20061). Zoha Hayat Bhatti and 5 others, 2026-02. People were right 37.5% of the time when asked whether a caller was AI. Guessing would do better.
- [Audio Deepfake Detection at the First Greeting: "Hi!"](https://arxiv.org/abs/2601.19573). Haohan Shi and 4 others, 2026-01. Tries to spot a fake voice from the first hello.
- [On Deepfake Voice Detection -- It's All in the Presentation](https://arxiv.org/abs/2509.26471). Héctor Delgado and 5 others, 2025-09. How a fake voice reaches the ear matters as much as how it was made.
- [Perturbed Public Voices (P²V): A Dataset for Robust Audio Deepfake Detection](https://arxiv.org/abs/2508.10949). Chongyang Gao and 4 others, 2025-08. 22 detectors of cloned voices lost 43% of their performance on more realistic recordings.
- [PITCH: AI-assisted Tagging of Deepfake Audio Calls using Challenge-Response](https://arxiv.org/abs/2402.18085). Govind Mittal and 4 others, 2024-02. Asks a suspected cloned caller to do something a clone finds hard.

## What attackers can do

- [VishingArena: Evaluating Role-Dependent Safety of AI Agents under Social-Engineering Attacks](https://arxiv.org/abs/2612.01196). Jeongmin Lee and 2 others, 2026-12. The same model behaves differently depending on where it sits in the call.
- [FEND: Far-End Detection in Outbound Voice AI Calls](https://arxiv.org/abs/2611.18050). Abhishek Kumar and 2 others, 2026-11. Tells whether an automated caller has reached a person, a machine or another agent.
- [Evaluating AI Models' Capability to Automate Voice Phishing Attacks](https://arxiv.org/abs/2607.09970). Fred Heiding and 7 others, 2026-07. Up to 36% of people would or might comply when an AI caller claimed to be a relative in distress.
- [ScamAgents: How AI Agents Can Simulate Human-Level Scam Calls](https://arxiv.org/abs/2508.06457). Sanket Badhe, 2025-08. Shows that a chain of AI agents can run a full scam call.
- [Talking Like a Phisher: LLM-Based Attacks on Voice Phishing Classifiers](https://arxiv.org/abs/2507.16291). Wenhao Li and 3 others, 2025-07. Rewording by a language model gets scam scripts past classifiers.
- [On the Feasibility of Fully AI-automated Vishing Attacks](https://arxiv.org/abs/2409.13793). João Figueiredo and 4 others, 2024-09. Built an automated scam caller to measure how convincing it is.

## Answering back

- [The Promise of Strategic Agentic Scambaiting](https://arxiv.org/abs/2611.08170). Abhishek Satyam and 4 others, 2026-11. Argues for scam-baiting with agents that plan ahead.
- [Game of Phones: Harnessing Game Theory and LLMs in 'Bot Wars' to Counteract Phone Scams](https://arxiv.org/abs/2610.26781). Nardine Basta and 3 others, 2026-10. Uses game theory to decide how a decoy should answer.
- [Your Token Is Gone: A Token-Consumption Countermeasure for Disrupting LLM-Based Scam Systems](https://arxiv.org/abs/2610.30666). Fudu Xing and 2 others, 2026-10. Makes automated scammers spend more to run a call.
- [Send to which account? Evaluation of an LLM-based Scambaiting System](https://arxiv.org/abs/2509.08493). Hossein Siadati and 2 others, 2025-09. Measures a system that keeps scammers writing until they name an account.
- [AI-in-the-Loop: Privacy Preserving Real-Time Scam Detection and Conversational Scambaiting by Leveraging LLMs and Federated Learning](https://arxiv.org/abs/2509.05362). Ismail Hossain and 3 others, 2025-09. Combines live detection with an assistant that talks to the scammer, while keeping data private.
- [ASRJam: Human-Friendly AI Speech Jamming to Prevent Automated Phone Scams](https://arxiv.org/abs/2506.11125). Freddie Grabovski and 2 others, 2025-06. Changes speech so that an automated scam caller mishears it and people do not.

## The people being called

- ["I Don't Think It's a Scam": A First Look at Family Intervention Barriers in Elder Abuse Discussions on Reddit and Baidu Tieba](https://arxiv.org/abs/2611.24899). Yipeng Wang and 6 others, 2026-11. In 68% of Reddit posts that recorded a reaction, the older adult resisted help or stayed involved.
- [Scam Town: Can Scam Education Spread Like a Vaccine?](https://arxiv.org/abs/2610.25040). Simiao Ren and 8 others, 2026-10. Asks whether lessons about scams spread from person to person.
- [ImmuniFraug: A Metacognitive Intervention Anti-Fraud Approach to Enhance Undergraduate Students' Cyber Fraud Awareness](https://arxiv.org/abs/2601.06774). Xiangzhe Yuan and 4 others, 2026-01. Students practise against a simulated fraudster.
- [Debiasing the Influence of Demographic and Appearance Cues in Social Engineering via Role-Taking: Negative Results](https://arxiv.org/abs/2509.23271). Tourjana Islam Supti and 7 others, 2025-09. Playing the other role did not reduce the pull of how a caller looks and sounds. A negative result, published.
- [ShieldUp!: Inoculating Users Against Online Scams Using A Game Based Intervention](https://arxiv.org/abs/2503.12341). Abhishek Roy and 2 others, 2025-03. 3,000 people in India practised spotting scams in a game. Their skill was measured again 21 days later.

## Warnings

- [Making Sense of Scams: Understanding Scam Conversations Through Multi-Level Alignment](https://arxiv.org/abs/2604.23973). Zhenyu Mao and 6 others, 2026-04. 30 people did better with explained hints than with keyword alerts: F1 rose by 0.21.
- ["It Warned Me Just at the Right Moment": Exploring LLM-based Real-time Detection of Phone Scams](https://arxiv.org/abs/2502.03964). Zitong Shen and 5 others, 2025-02. A language model can warn during a phone scam. The study tests it live with people.
- [(Blind) Users Really Do Heed Aural Telephone Scam Warnings](https://arxiv.org/abs/2412.04014). Filipo Sharevski and 3 others, 2024-12. Spoken warnings before a call were tested with 36 blind and 36 sighted people.
- [Forewarning reduces fraud susceptibility in vulnerable consumers](https://pmc.ncbi.nlm.nih.gov/articles/PMC4199235/). Susanne Scheibe and 6 others, 2014. A mock scam was pitched two or four weeks after a warning. The warnings still helped.

## Privacy and law

- [One Size Fits All? A Modular Adaptive Sanitization Kit (MASK) for Customizable Privacy-Preserving Phone Scam Detection](https://arxiv.org/abs/2510.18493). Kangzhong Wang and 6 others, 2025-10. Lets people choose how much of a call is hidden before it is checked.

## Money lost

- [FTC Data Show People Reported Losing $3.5 Billion to Imposter Scams in 2025](https://www.ftc.gov/news-events/news/press-releases/2026/06/ftc-data-show-people-reported-losing-3-point-5-billion-imposter-scams-2025). US Federal Trade Commission, 2026-06. Reported losses to people pretending to be someone else, nearly three times the 2020 figure.

## Products and companies

- [Apate sends AI agents undercover to get scammed](https://techcrunch.com/2026/10/14/apate-sends-ai-agents-undercover-to-get-scammed-so-they-can-gather-fraud-intelligence/). TechCrunch, 2026-10. Decoys sold to banks and phone companies.
- [Savi's app aims to protect consumers from realistic AI scams](https://techcrunch.com/2026/07/07/savis-app-aims-to-protect-consumers-from-realistic-ai-scams-like-kidnappers-demanding-ransom/). TechCrunch, 2026-07. A paid app that can join a live call.
- [BeeSafe AI](https://www.ycombinator.com/companies/beesafe-ai). Y Combinator, 2026-01. Undercover agents that collect evidence, starting with banks.
- [User privacy app Cloaked adds AI-powered caller screening](https://techcrunch.com/2025/07/22/user-privacy-app-cloaked-adds-ai-powered-caller-screening). TechCrunch, 2025-07. An assistant that answers unknown callers first.
- [Introducing Hiya AI Phone](https://blog.hiya.com/introducing-hiya-ai-phone-revolutionizing-your-phone-conversations). Hiya. A phone app that screens calls and warns during them.
- [ThirdEar](https://apps.apple.com/us/app/thirdear/id6756267814). App Store. People, helped by software, listen in when you ask.
