// Written by Finders. Format: see ../jobs.ts.
export const TECHNOLOGY = `
@ software | Software engineering | software-developer:0,1,2,3 | computing | 4
path: A degree in computer science or software engineering, or a strong portfolio without one.
start: Build one small tool that a real person will use this month.
+ Software developer [software-developer] (Software Engineer; Application Developer; Enterprise Software Engineer) | Builds the apps and websites people use.
+ Frontend developer [frontend] (Frontend Engineer; Web Developer) | Builds what people see and touch on a website.
+ Backend developer [backend] (Backend Engineer) | Builds the servers, rules and data behind an app.
+ Mobile developer [mobile] (Mobile App Developer) | Makes apps for phones.
+ Full-stack developer (Full-Stack Engineer) | Builds a whole product, from the screen to the database.
! Build one small app from the database to the button, alone. | You can follow one click through every layer.
React and TypeScript :: Build screens from parts, and let types catch mistakes early.
A server and its API :: Node, Python or Java. Give clear answers to the front end.
Signing in from end to end :: Form, server, session and reset, all safe.
One feature, alone :: Table, API, screen, test and release, without waiting for anyone.
Knowing when to go deeper :: Ask a specialist about hard design, speed or security problems.
+ Software architect (Enterprise Architect; Solutions Architect) | Decides how the parts of a large system fit together.
! Draw a system you use, then draw it for a hundred times more people. | You can say what you gave up for each choice.
System design :: Draw the parts, how they talk, and what happens when one stops.
Trade-offs :: Every choice costs something. Name the cost out loud.
Decision records :: One page: the problem, the choices, what you chose and why.
Integration :: Join old and new systems without stopping the business.
Guiding teams :: Convince with reasons and working examples, not with your title.
+ Android developer | Builds apps for Android phones.
! Build an app with offline data and publish it to testers. | It survives turning the phone, and a phone with little memory.
Kotlin :: The main language for Android today.
Jetpack Compose :: Describe the screen in code, and let it update itself.
Old and cheap phones :: Test on a slow one. Most of the world uses it.
Background work :: Sync without emptying the battery.
Play Store :: Signing, testing groups, reviews and policy.
+ iOS developer | Builds apps for iPhone and iPad.
! Build a small app in Swift that follows Apple's own guidelines. | It passed the review, or you know why it did not.
Swift :: Clear, safe and made by Apple for this.
SwiftUI :: Build screens for every Apple size from one description.
Apple's design rules :: People notice when an app does not feel at home.
Memory and speed :: Use Instruments to see what is slow.
App Store review :: Know the usual reasons for refusal before you send it.
+ Cross-platform app developer (Cross-Platform Developer; Flutter Developer; React Native Developer) | Makes one app that runs on both kinds of phone.
! Build one app from one code base and run it on both kinds of phone. | It feels at home on each.
Flutter or React Native :: Choose one. Dart for the first, JavaScript for the second.
Native code when needed :: Call the phone's own features in Kotlin or Swift.
One design, two habits :: Back buttons, dates and menus differ on each system.
Releases to two stores :: Different rules, dates and pictures.
Speed on both :: Measure each. They are slow in different places.
+ Desktop application developer | Builds programs that run on a computer.
! Make a small tool that works without the internet and updates itself. | Someone installed it without your help.
C#, C++ or Java :: The common languages for desktop software.
Windows, Mac and Linux :: Files, menus and shortcuts work differently on each.
Electron or Tauri :: Build desktop apps with web tools.
Installers and updates :: Easy to install, quiet to update, safe to remove.
Working with no internet :: Save locally first, then sync.
+ Embedded software engineer (Firmware Engineer) | Writes the code inside machines, cars and devices.
! Read a sensor with a small board and run it on a battery for a week. | It recovers by itself after a crash.
C and C++ :: Close to the hardware, with no waste.
Microcontrollers :: Read a sensor, move a motor, save power.
Real-time systems :: Some answers are wrong if they come late.
Reading a datasheet :: The chip's own manual is your best friend.
Testing on hardware :: Use an oscilloscope to see what the code truly does.
+ Systems programmer (Performance Engineer; Distributed Systems Engineer) | Makes operating systems, databases and very fast software.
! Write a tiny shell or memory allocator in C or Rust. | You can find a memory error with a tool, not by luck.
Rust, C or C++ :: Full control of memory, and full responsibility.
How an operating system works :: Processes, files, memory and scheduling.
Doing many things at once :: Threads, locks and the bugs they bring.
Measuring speed :: Find the slow part before you change anything.
Many machines as one :: Agreement, copies and what to do when the network breaks.
+ API and integration developer (API Developer; Integration Engineer; SDK Engineer) | Connects systems so they can share data.
! Connect two services that were never meant to talk. | It carries on after one of them was down.
API design :: Clear names, stable versions and helpful errors.
Webhooks and events :: Tell other systems the moment something happens.
Safe access :: Keys, OAuth and limits for each caller.
SDKs :: Small libraries that make your API easy in each language.
Documentation :: An example that works when it is copied.
+ Game developer (Graphics Programmer) | Builds games and the worlds inside them.
! Finish one very small game with sound, a menu and an end. | A child played it twice.
Unity, Unreal or Godot :: Finish one tiny game in one of them.
Game loops and physics :: Move, collide and respond sixty times a second.
Mathematics of space :: Vectors and matrices move everything.
Shaders and light :: Small programs that draw the picture.
Playtesting :: Watch silently. The player is always right about being bored.
+ Platform engineer (Developer Experience Engineer) | Builds the tools other developers use every day.
! Make starting a new project take ten minutes, not two days. | Another developer used it without asking you.
Internal tools :: Treat your colleagues as customers.
Golden paths :: Make the right way the easiest way.
Kubernetes and cloud :: Hide the hard parts behind something simple.
Build speed :: Every minute saved is saved a hundred times a day.
Asking and measuring :: Find out what slows people before you build.
+ Blockchain developer (Smart Contract Engineer; Web3 Developer) | Writes programs that run on a shared public ledger.
! Write one small contract on a test network and attack it yourself. | You can say when a normal database is better.
How a blockchain works :: Blocks, signatures and agreement without a boss.
Solidity :: The most used language for smart contracts.
Contract security :: Money is at stake, and code is hard to change later.
Test networks :: Practise with money that is not real.
Honest judgement :: Many projects fail or cheat. Learn to say no.
+ AR and VR developer (AR/VR Developer) | Builds worlds you can stand in, or things placed in yours.
! Build one room that you can walk through and touch. | Nobody felt sick after ten minutes.
Unity or Unreal :: Both support the main headsets.
Moving without sickness :: Keep the speed high and the camera calm.
Hands and space :: Design for reaching, not for clicking.
3D models :: Import, simplify and light them.
Uses beyond games :: Training, medicine, repair and design.

@ devops | DevOps and infrastructure | devops:0,1,3 | computing | 4
path: A degree in computing helps, but many come from system administration or development.
start: Put one small app on a cheap server and make it release itself.
+ DevOps engineer [devops] (CI/CD Engineer; Build and Release Engineer; Automation Engineer; Configuration Management Engineer) | Gets code to users quickly and safely.
+ Site reliability engineer (Site Reliability Engineer (SRE); SRE; Reliability Engineer; Production Engineer; Observability Engineer) | Keeps large services up, and learns from each failure.
! Set a goal for how often one service may fail, and measure it for a month. | You used the numbers to say "not yet" to a release.
Service targets :: Agree how much failure is acceptable, and measure it.
Metrics, logs and traces :: Three views of the same problem.
Being on call :: Clear steps, a calm voice and enough sleep.
Learning after failure :: Fix the system, not the person.
Capacity planning :: Know when you will run out, before you do.
+ Infrastructure engineer (Infrastructure as Code Engineer; Hybrid Cloud Engineer) | Builds the servers, networks and storage under everything.
! Build a small network with servers from code, twice. | Both came out the same.
Terraform :: Describe it in code, review it, apply it.
Servers and storage :: In your own building, in the cloud, or both.
Networks :: Private ranges, routes, firewalls and load balancers.
Recovery plans :: Practise losing a whole data centre.
Patching :: Hundreds of machines updated without anyone noticing.
+ Systems administrator (Linux Administrator; Windows Server Administrator) | Keeps an organisation's computers and accounts working.
! Look after one real server for three months: updates, users, backups. | You restored a lost file in front of its owner.
Linux administration :: Users, services, disks and scheduled jobs.
Windows Server :: Active Directory, group policies and file shares.
Scripts :: Bash or PowerShell for each job you repeat.
Backups and restores :: Test a restore every month.
Helping users :: Patience is part of the job.
+ Kubernetes engineer (Container Engineer) | Runs hundreds of containers as one system.
! Run a small cluster, then break a machine on purpose. | Users noticed nothing, and you can explain why.
Containers, deeply :: Images, layers, users and limits.
Cluster parts :: What the control plane does, and what nodes do.
Networking and ingress :: How a request finds the right pod.
Security rules :: Who can run what, and as whom.
Upgrades :: Move a live cluster to a new version, step by step.

@ cloud | Cloud computing | devops:0,2,3 | computing | 4
path: A degree in computing helps. A cloud certificate and real projects can replace it.
start: Open a free cloud account, set a spending alert, and publish one page.
+ Cloud engineer (AWS Cloud Engineer; Azure Cloud Engineer; Google Cloud Engineer; Cloud Infrastructure Engineer; Cloud DevOps Engineer; Multi-Cloud Engineer) | Builds and runs systems on rented computers.
! Move one small app to a cloud with alerts, backups and a spending limit. | You can rebuild it from code and explain the bill.
One cloud, well :: AWS, Azure or Google Cloud. The ideas carry over.
Identity and access :: Most cloud accidents begin with too much permission.
Virtual networks :: Public, private, and the doors between them.
Managed services :: Know when to rent the database, and when to run it.
First certificate :: The entry exam of your provider gives you a clear path.
+ Cloud architect (Cloud Solutions Architect) | Designs cloud systems that are safe, quick and affordable.
! Design one system in two ways: cheap and very safe. | You can help an owner choose between them.
Reference designs :: Study the provider's own examples, then question them.
Failure by design :: Assume a zone will go down today.
Cost models :: Know the monthly bill before you build.
Moving old systems :: Lift, change or replace. Choose for each one.
Workshops :: Draw with the customer, not for them.
+ Cloud security engineer | Keeps cloud accounts and data safe.
! Check one of your own cloud accounts against a public safety list. | No key is older than it should be, and nobody has more rights than needed.
Shared responsibility :: What the provider protects, and what you must.
Least access :: Start from nothing, then add.
Keys and encryption :: Who holds the key matters most.
Watching for changes :: Alert when someone opens a door.
Security as code :: Check each change before it goes live.
+ Cloud network engineer | Connects offices, clouds and users.
! Join two private networks and prove what can and cannot pass. | You can find a lost packet across both.
Private links :: VPN and direct lines between buildings and cloud.
Load balancing :: Share the traffic, and remove the ill server.
DNS :: Small records that can stop a whole company.
Zero trust :: Check each request, also from inside.
Finding slow paths :: Trace where the time goes.
+ Cloud database engineer | Runs databases that never sleep.
! Move a database to the cloud with almost no stop, then practise going back. | You know how much data you could lose, in minutes.
Managed databases :: What is done for you, and what is not.
Copies and failover :: Lose a machine and keep the data.
Tuning queries :: Read the plan, add the right index.
Moving data safely :: Compare counts and samples after each move.
Backup and point in time :: Go back to one minute before the mistake.
+ FinOps engineer (Cloud FinOps Engineer) | Helps teams spend less on the cloud.
! Take one cloud bill and find a fifth to save. | Each cost has an owner's name beside it.
Reading the bill :: Find the ten lines that matter.
Tags :: Every cost needs an owner.
Discount plans :: Promise use, pay less, and know the risk.
Turning things off :: Test systems do not need to run at night.
Talking to engineers :: Show the cost of a design, without blame.
+ Serverless engineer | Builds apps without managing servers.
! Build one small job that runs only when it is needed. | You know its cost per thousand runs and its slowest start.
Functions :: Small code that runs when something happens.
Events and queues :: Join pieces that never meet.
Cold starts :: Why the first call is slow, and how to help.
Limits :: Time, memory and how many run at once.
Tracing :: Follow one request through twenty small parts.

@ ai | Artificial intelligence | ai-engineer:0,1,2 | computing | 4 | m
path: A degree in computing, mathematics or engineering. Research posts ask for a master's or a PhD.
start: Train one small model on a data set you understand, and explain its mistakes.
+ AI engineer [ai-engineer] (Applied AI Engineer; AI Solutions Architect) | Builds products with AI models inside.
+ Machine learning engineer (Deep Learning Engineer; Recommendation Systems Engineer) | Trains models and puts them to work.
! Take one model from a notebook to a service with tests. | You notice when the data changes and the model gets worse.
Feature pipelines :: The same data steps in training and in use.
Training at scale :: Many cards, saved steps and careful cost.
Choosing a model :: The simplest that meets the need.
Offline and live tests :: A better score is not always a better product.
Ranking and suggestions :: Decide what to show first, and why.
+ MLOps engineer (AI Infrastructure Engineer; AI Platform Engineer) | Keeps models trained, served and watched.
! Make training repeat itself with versions of data, code and model. | You can bring back last month's model in minutes.
Tracking experiments :: Which data, code and settings gave this result?
Serving models :: Quick, cheap and with a way back.
Graphics cards :: Schedule, share and fill them.
Drift :: Notice when the world no longer matches the training data.
Automatic retraining :: With checks before anything goes live.
+ Language model engineer (Generative AI Engineer; LLM Engineer; Prompt Engineer) | Builds with models that read and write.
! Build one feature on a language model, with a test set and a cost limit. | You can show that a new prompt is better, with a score.
Clear prompts :: Task, rules, examples and form of the answer.
Finding the right pages :: Search your own documents before the model answers.
Test sets :: Real questions with good answers, run on each change.
Cost and speed :: Smaller models, shorter text and saved answers.
Attacks through text :: People will try to talk your model out of its rules.
+ AI agent engineer (Multi-Agent Systems Engineer; Autonomous Systems Engineer) | Builds AI that can use tools and finish tasks.
! Build an agent that does one job with two tools, and asks before anything risky. | It stops by itself when it is lost.
Tool design :: Give each tool one clear job and a clear error.
Plans and memory :: What it should keep, and what it should forget.
Limits and approval :: Ask a person before anything that cannot be undone.
Following each step :: Record what it did and why.
When not to :: A simple script is often better.
+ NLP engineer (Speech Recognition Engineer) | Teaches computers to work with human language.
! Sort a thousand messages in your own language by topic. | You know where it fails, and for whose way of speaking.
Text as numbers :: Tokens and embeddings.
Speech to text :: Accents, noise and people who talk at once.
Less common languages :: Little data, so collect it with care and permission.
Judging quality :: Scores help, but native speakers decide.
Linguistics :: Knowing how language works saves a lot of guessing.
+ Computer vision engineer | Teaches computers to understand pictures and video.
! Train a small detector on two hundred photos you took. | It works in bad light, or you can say when it does not.
Image basics :: Pixels, colour, filters and cameras.
Finding and naming objects :: Boxes, masks and labels.
Labelling data :: Clear rules, then check the labellers.
Running on small devices :: Fit the model in a camera or a phone.
Hard conditions :: Night, rain and faces the data forgot.
+ Robotics AI engineer (Reinforcement Learning Engineer) | Helps machines learn to move and decide.
! Teach a robot in a simulator, then try it in the real world. | You can explain the gap between the two.
Learning by reward :: Be careful what you reward. You will get it.
Simulators :: Crash a thousand times for free.
From simulation to life :: The real floor is never as clean.
Sensors and position :: Where am I, and what is around me?
Safety :: A stop button that always works.
+ AI research scientist | Invents new methods and tests them honestly.
! Repeat the main result of one recent paper on a small scale. | You found one thing the paper did not say.
Deep mathematics :: Probability, optimisation and linear algebra.
Reading papers :: Many, quickly, and a few very slowly.
Repeating results :: Rebuild a known paper before you try to beat it.
Writing and conferences :: Clear claims with fair comparisons.
A PhD :: Usual for this work, though not for all of it.
+ AI safety and evaluation engineer (AI Safety Engineer; AI Evaluation Engineer) | Finds out how AI fails before it harms someone.
! Write a hundred hard tests for one model, in more than one language. | The team fixed something because of you.
Building tests :: Turn a worry into something you can measure.
Trying to break it :: Attack it as a bad user would, with permission.
Fairness :: Compare results between groups of people.
Rules and laws :: AI laws are new and differ by region. Follow them.
Clear reports :: What fails, how often, how badly.

@ data | Data and analytics | data-analyst:0,1,2 | computing | 4
path: A degree in statistics, computing, economics or similar, or proof through projects.
start: Take a public data set about your own country and answer one question with it.
+ Data analyst [data-analyst] (Statistical Analyst; Data Visualization Specialist) | Turns numbers into answers people can use.
+ Data scientist (Research Data Scientist) | Uses data to predict, explain and decide.
! Answer one real question for a real person, from raw data to advice. | They acted on it, and you followed what happened.
Machine learning :: Predict, then prove it on data it has not seen.
Experiments :: A fair test beats a clever model.
Python for data :: pandas, scikit-learn and clean notebooks.
Cause and effect :: Know what would have happened anyway.
Telling the story :: Decision first, method last.
+ Data engineer (Big Data Engineer; ETL Developer; Data Warehouse Engineer; Data Quality Engineer) | Builds the pipes that bring clean data to everyone.
! Build a pipeline that runs every night and tells you when it fails. | Running it twice changes nothing.
Pipelines :: Move data on time, and run again safely after a failure.
Warehouses :: Design tables for questions, not for apps.
Spark or similar :: When one machine is not enough.
Data tests :: Catch the empty column before the manager does.
Streaming :: For the few things that cannot wait until tomorrow.
+ Analytics engineer (BI Developer; Business Intelligence Analyst) | Turns raw data into tables and dashboards people trust.
! Turn raw tables into five clean ones with tests and descriptions. | Two teams now get the same number.
Data modelling :: One clear table for each thing in the business.
dbt :: Tested, documented SQL, kept in Git.
One meaning for each number :: Agree what "active customer" means, once.
Power BI, Tableau or Looker :: Quick, simple pages with one purpose.
Teaching others :: The best dashboard is one people use without you.
+ Database administrator (Database Developer; Database Architect) | Keeps databases quick, safe and always there.
! Speed up one slow query and practise a full restore. | You know the time each of them takes.
PostgreSQL, Oracle or SQL Server :: Know one down to its settings.
Backup and recovery :: How much can you lose, and how quickly can you return?
Tuning :: Indexes, plans, locks and memory.
Access :: Who may see salaries? Prove it.
Upgrades :: At night, with a way back.
+ Data architect (Data Governance Specialist) | Decides how a whole organisation keeps and shares data.
! Draw where one organisation's data is born, moves and dies. | People agree on what "customer" means.
A map of the data :: What exists, where, and who owns it.
Standards :: Names, formats and rules everyone can follow.
Privacy law :: GDPR and similar laws shape your design.
Quality :: Measure it, and give each problem an owner.
Working with leaders :: Data rules fail without their support.
+ Quantitative analyst | Uses mathematics to price, predict and trade.
! Test one trading idea on old data with real costs in it. | You can say why it might fail tomorrow.
Probability and calculus :: At degree level or above.
Python and C++ :: One to explore, one for speed.
Markets :: Shares, bonds, options and what moves them.
Testing on the past :: Easy to fool yourself. Learn how.
Risk :: The rare day matters more than the usual one.

@ cybersecurity | Cybersecurity | security-specialist:0,1,2 | computing | 4
path: A degree in computing, or work in IT support or networks first, then certificates.
start: Set up a safe practice lab on your own computer and break something in it.
+ Security specialist [security-specialist] (Cybersecurity Engineer; Security Operations Engineer; Blue Team Engineer) | Protects systems and people's data from attack.
+ Security analyst (SOC Analyst; Threat Intelligence Analyst; Vulnerability Management Specialist) | Watches for attacks and answers first.
! Read one day of logs from your own network and explain each alert. | You can tell noise from danger in minutes.
Reading alerts :: Real, false or unclear? Decide quickly, with reasons.
Log search tools :: Splunk, Elastic or Sentinel.
Known attack patterns :: The MITRE ATT&CK list is free and widely used.
Weak points :: Scan, sort by real risk, and follow the fix.
Handing over :: The night team must know what the day team saw.
+ Penetration tester (Ethical Hacker; Red Team Engineer; Purple Team Engineer; Security Test Engineer) | Attacks systems, with permission, to find the holes.
! Finish a legal practice network and write a full report. | The owner could fix everything from your pages.
Written permission :: No paper, no test. Ever.
Web testing :: Burp Suite, and the OWASP Testing Guide.
Network testing :: Scan, get in, move, stop where you agreed.
Reports :: What, how, how bad and how to fix it.
Practice labs :: Hack The Box and TryHackMe are legal places to learn.
+ Incident responder and forensics analyst (Incident Response Analyst; Digital Forensics Analyst; Malware Analyst) | Finds out what happened after an attack, and stops it.
! Copy a practice disk safely and rebuild what happened, hour by hour. | Your notes would stand in a court.
First hour :: Contain it without destroying the evidence.
Disk and memory :: What was run, when and by whom.
Taking malware apart :: In a closed lab, never on your own machine.
Chain of evidence :: Good enough for a court.
Timeline :: One clear story from thousands of lines.
+ Application security engineer | Helps developers write code that is hard to attack.
! Find and fix five holes in a practice app. | Developers ask for your review and do not hide from it.
Reading code for danger :: Follow what the user types to where it lands.
Threat modelling :: What could go wrong, before it is built.
Scanners in the pipeline :: Useful, if you remove the noise.
Libraries :: Old ones bring old holes.
Teaching developers :: Be the person they like to ask.
+ Network security engineer | Guards the roads that data travels on.
! Split one network into zones and watch what crosses. | One infected laptop could not reach the rest.
Firewalls and segments :: One broken office should stay one broken office.
Detecting intruders :: What does strange traffic look like?
VPN and zero trust :: Check who, from where, on what device.
Wireless security :: Guests, staff and devices, apart.
Attack floods :: Plan for a DDoS before it comes.
+ Security architect | Designs safety into large systems.
! Draw one system and mark where trust changes. | You chose three controls and can say what each one costs.
Frameworks :: NIST and ISO 27001 as a base, not a cage.
Layers :: When one fails, the next one holds.
Identity :: The new front door of each company.
Risk talks :: In money and time, not in fear.
Reviewing designs :: Early, short and helpful.
+ Identity and access engineer (Identity and Access Management Engineer) | Makes sure the right people get in, and only them.
! Set up single sign-on with a second step for one small app. | Someone who leaves loses every key the same day.
Single sign-on :: One login, many systems.
Joining, moving, leaving :: Remove access the same day.
Strong second checks :: Passkeys and apps, not text messages.
Admin accounts :: Locked away, borrowed, recorded.
Standards :: SAML, OAuth and OpenID Connect.
+ Cryptography engineer | Builds and checks the mathematics that keeps secrets.
! Break a weak old cipher, then use a modern library the right way. | You would never write your own for real use.
Number theory and algebra :: The base under all of it.
Never invent your own :: Use known methods, correctly.
Keys :: Making, storing, changing and destroying them.
Side doors :: Timing and power can leak a secret.
After quantum :: New standards are arriving. Follow NIST.
+ Security governance analyst (Governance, Risk and Compliance (GRC) Analyst; GRC Analyst; Security Auditor; Information Security Officer; Security Consultant; Cybersecurity Consultant) | Makes security rules that people can follow, and proves they work.
! Check one small office against a known standard. | They have a list of ten things, in the right order.
Risk registers :: What, how likely, how bad, who owns it.
Policies :: Two pages people read beat fifty they do not.
Audits :: ISO 27001 and SOC 2: collect proof all year.
Suppliers :: Their weakness becomes yours.
Talking to the board :: Three risks, three choices, one page.

@ networks | Networks and telecoms | network-engineer:0,1,2 | computing | 4
path: A degree in IT, telecoms or electrical engineering, or a college course with certificates.
start: Build a small network at home or in a simulator, and break it on purpose.
+ Network engineer [network-engineer] (Network Administrator; ISP Engineer; Network Automation Engineer) | Keeps offices, banks and phones connected.
+ Network architect | Designs networks for whole companies.
! Design the network for a school with three buildings, with costs. | It still works when any one link is cut.
Large designs :: Offices, data centres and cloud as one.
No single point of failure :: Two paths, two devices, two power lines.
Choosing equipment :: Needs first, brand last.
Growth :: Plan for three times today's traffic.
Documents :: A drawing that the night team can use.
+ Wireless and radio engineer (Wireless Network Engineer; Radio Frequency Engineer; 5G Engineer; Telecom Engineer; Telecommunications Engineer) | Moves voice and data through the air.
! Walk a building with a phone and map the signal. | You moved one access point and can show the difference.
Radio waves :: Power, frequency, distance and walls.
Mobile networks :: From the phone to the tower to the core.
Planning towers :: Cover people, not only land.
Field measuring :: Drive, walk and measure.
4G and 5G :: What truly changed, and what is advertising.
+ Network operations engineer (NOC Engineer) | Watches the network day and night.
! Watch one network for two weeks and write a guide for its three most common faults. | A new colleague fixed one from your guide.
Monitoring screens :: See the one red light that matters.
Following steps :: Clear, tested instructions at three in the morning.
Escalating :: Who to wake, and when.
Tickets :: Short, exact and complete.
Shift life :: Sleep is part of doing this well.
+ Fibre and satellite engineer (Fiber Optic Engineer; Satellite Communications Engineer) | Builds the long links between towns and countries.
! Practise joining fibre with a trainer and measure the loss. | You can plan a link and its budget on paper.
Light in glass :: Loss, bends and distance.
Joining fibre :: Clean, cut, melt and test.
Satellite links :: Delay, weather and pointing.
Reading test traces :: Find the break to the metre.
Working at height and in trenches :: Safety before speed.
+ VoIP engineer | Runs phone calls over the internet.
! Set up two phones over a small network and make the line bad on purpose. | You know which setting saved the call.
SIP and calls :: How a call starts, rings and ends.
Voice quality :: Delay and lost packets make people shout.
Phone systems :: Asterisk is free and a good teacher.
Call centres :: Queues, menus and recordings.
Fraud :: Hacked phone systems call costly numbers.

@ quality | Software testing | testing:0,1,2 | computing | 4
path: A degree helps, but careful people also enter from support, teaching and other work.
start: Choose a public app and write five clear bug reports about it.
+ QA engineer [testing] (Software Test Engineer; Manual Tester; Compatibility Tester) | Finds the problems before the users do.
+ Test automation engineer (Automation Test Engineer; SDET; SDET (Software Development Engineer in Test); QA Automation Architect; API Test Engineer) | Writes code that tests other code.
! Write ten checks for one app that run on each change. | They fail only for real reasons.
Playwright, Cypress or Selenium :: Know one well.
Test design in code :: Clear, separate and easy to change.
API tests :: Quicker and steadier than the screen.
Running in the pipeline :: Fast enough that nobody skips them.
Tests that fail at random :: Find the cause, or remove the test.
+ Performance tester (Performance Test Engineer; Load Test Engineer) | Finds out how much a system can carry.
! Load a test site until it bends, and find what bent first. | The team knows how many users it can carry.
Realistic load :: Copy what real people do.
k6, JMeter or Gatling :: Start small and grow.
Reading the result :: The slowest five in a hundred tell the story.
Finding the narrow part :: Database, network, code or memory?
Before the big day :: Sales, exams and elections have a date.
+ Mobile and accessibility tester (Mobile Test Engineer; Accessibility Tester) | Checks apps for every phone and every person.
! Test one app with a screen reader, large text and an old phone. | A person with low vision agrees with your list.
Real devices :: Old, small, cracked and full.
Screen readers :: Use the app with your eyes closed.
Accessibility rules :: WCAG, and what each level asks.
Weak signal :: Lifts, buses and villages.
Interrupted :: A call, a low battery, a turned screen.
+ Test manager (Quality Engineering Manager) | Leads the people who guard quality.
! Plan the testing of one release with too little time. | You said what was not tested, and why that was all right.
Test strategy :: What to test deeply, lightly, or not at all.
Saying if it is ready :: With facts, on the day.
Growing testers :: Give each one something harder.
Measures that help :: Escaped bugs, not number of tests.
Friends with developers :: Quality belongs to both.

@ it | IT, hardware and product | software-developer:0,2,3 | computing | 4
path: A degree in IT, computing or business. Support jobs often need only a certificate.
start: Fix computer problems for five people and write down each cause.
+ IT support specialist (Technical Support Engineer) | Helps people when technology stops working.
! Help twenty people and write down each problem and its answer. | People feel less stupid after talking to you.
Good questions :: What did you do, what happened, what changed?
Windows, Mac and phones :: Accounts, printers, updates and mail.
Remote help :: Guide someone calmly without seeing their screen.
Tickets and notes :: The next person should not start from zero.
First certificate :: CompTIA A+ or Google IT Support.
+ IT business analyst (IT Consultant; Technology Consultant) | Turns what people need into what gets built.
! Sit with one team, draw how they work, and write what they need. | The developers built the right thing first time.
Interviews :: Find the need behind the request.
Drawing a process :: Today, and how it should be.
Requirements :: Clear enough to test.
A little SQL :: Check the facts yourself.
Between two worlds :: Speak business and technology in the same meeting.
+ Product manager (Technical Product Manager; Product Operations Manager) | Decides what to build, and why.
! Talk to ten users, choose one problem, and say no to three good ideas. | You can show what changed for the users.
Talking to users :: Every week, not once a year.
Choosing :: Say no to good ideas, to make room for the best one.
Clear briefs :: Problem, people, result. Not a list of buttons.
Numbers :: Did it change what people do?
Leading without power :: Engineers follow reasons, not orders.
+ IT project manager | Gets technology projects finished.
! Run one small software project with a weekly plan people can see. | Nobody was surprised at the end.
Scope :: What is in, and what is out, in writing.
Agile and Scrum :: Short cycles, and honest reviews.
Risks :: A list you read every week.
Suppliers :: Contracts, dates and polite pressure.
Reports :: Green, amber, red, and tell the truth.
+ IoT and hardware engineer (IoT Engineer; Computer Hardware Engineer; Computer Systems Engineer) | Joins sensors, devices and the internet.
! Build a small device that sends its data safely and can be updated. | It ran for a month without you touching it.
Electronics :: Boards, power and solder.
Microcontrollers :: ESP32 and Arduino are cheap and good.
Radio links :: Wi-Fi, Bluetooth and LoRa each fit a different distance.
Battery life :: Sleep most of the time.
Updating from far away :: Without turning the device into a brick.
+ Developer advocate | Helps developers use a tool, and speaks for them inside.
! Give one honest talk with a live demo and publish the code. | Strangers used it and wrote to you.
Code that teaches :: Small examples that run first time.
Speaking :: At a meetup of ten before a hall of a thousand.
Writing and video :: Answer the question people truly ask.
Bringing it back :: Tell the product team where people struggle.
Being trusted :: Say what the tool is bad at.
+ Technical writer | Explains hard things so people can use them.
! Rewrite one bad guide and watch someone follow it. | They finished without a question.
Know the reader :: What do they want to do right now?
Steps that work :: Follow your own guide on a clean computer.
Docs as code :: Markdown, Git and reviews.
API references :: Complete, with a real example each.
Cutting :: The best page is often half as long.
+ Research engineer | Turns new ideas from research into working systems.
! Make one research idea run ten times faster, with the same answer. | The researchers use your version now.
Reading papers :: Find the part that matters for your problem.
Prototypes :: Quick, rough and honest.
Fair tests :: Compare with the simple way.
Strong code :: Others will build on it.
Working with scientists :: Their question, your tools.
`;
