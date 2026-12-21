// Written by Finders. Format: see index.ts.
export const SOFTWARE = `
= software-developer
# How computers work | Know what happens under your code.
! Open a terminal, make a folder, write a five-line program in it and run it. Then break it and read the error. | You can explain to a friend what happens between typing an address and seeing the page.
What a program is :: A list of instructions the computer follows exactly. Learn how source code becomes something that runs. @ https://cs50.harvard.edu/x/
Files and the terminal :: Move around folders, run programs and read error messages without a mouse. You will use it every day. @ https://developer.mozilla.org/en-US/docs/Learn_web_development/Getting_started/Environment_setup/Command_line
How the internet works :: Follow one page from the address bar to the server and back. Learn what DNS, HTTP and a server each do. @ https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/How_does_the_Internet_work
~Binary and memory :: Know how numbers and text are stored, and why memory runs out. It makes strange bugs less strange.
# One language, well | Solve small problems without copying.
! Write a program that keeps a list of your spending and tells you the total for each week. | You can solve a small problem you have never seen, without copying an answer.
Choose one language :: Python or JavaScript are both good first choices. Stay with one until you can build something alone. @ https://docs.python.org/3/tutorial/
Variables, conditions and loops :: The three ideas every program is made of. Practise until you can write them without looking.
Functions :: Give a piece of work a name, so you can use it again and test it alone.
Lists and dictionaries :: The two ways you will keep most data. Know when each one fits.
Reading errors :: Read the last line first, find the file and line number, then change one thing at a time.
~Classes and objects :: A way to keep data together with what it can do. You will meet it in most large projects.
# Work like a team | Your code is safe, and others can read it.
! Put your spending program on GitHub with a README, then fix one bug on a branch and merge it. | Someone else can download your project and run it using only your README.
Git :: Save your work in steps, go back when it breaks, and try ideas on a branch. @ https://git-scm.com/book/en/v2
GitHub :: Put projects online, open pull requests, and answer comments on your code. @ https://docs.github.com/en/get-started
Clear names :: Choose names that say what a thing is. Most of your time goes on reading code, not writing it.
A useful README :: One page that says what the project does, how to run it, and what is not finished.
# Data | Store things and find them again.
! Move your spending list into a database and answer three questions about it with SQL. | You can draw the tables for a small shop on paper and explain why you split them that way.
SQL :: Ask a database questions: select, filter, join and group. It has stayed useful for decades. @ https://www.postgresql.org/docs/current/tutorial.html
Designing tables :: Decide what each table holds and how they connect, before you write code.
Calling an API :: Ask another program for data over the internet, and handle the day it does not answer.
~Indexes :: Why one search takes a second and another takes a minute, and how to fix it.
# Thinking tools | Choose a good way, not only a working way.
! Solve twenty small puzzles and write one line for each about why your way works. | You can say which of two solutions will be slower with a million rows, and why.
Common data structures :: Arrays, hash maps, stacks, queues and trees. Know what each is quick at.
Searching and sorting :: Write one or two by hand once. After that, use the ones your language gives you.
Cost of code :: Learn to say how the work grows when the data grows. Interviewers ask about it often.
Breaking a problem down :: Write the steps in plain words first. If you cannot say it, you cannot code it.
# Build and ship | Something real that strangers can open.
! Build one small thing that a real person near you needs, and put it online. | A stranger has used it without your help, and you have fixed what confused them.
One complete project :: Choose a real problem near you: a shop's stock, a clinic's queue. Finish it, even if it is small.
Testing :: Write code that checks your code, so a change today does not break last month's work.
Putting it online :: Deploy to a free host and send the link to ten people. Watch what they do.
Basic security :: Never trust what a user types, never store plain passwords, and keep keys out of Git. @ https://owasp.org/www-project-top-ten/
# Choose your side | Go deep in one kind of work.
! Spend two weeks on the web side and two on the data or phone side. Keep the one you did not want to stop. | You can name the kind of work you want and show one project that proves it.
Front end :: What people see and touch. It suits you if you care how things look and feel.
Back end :: Data, rules and servers. It suits you if you like order and hard questions.
Mobile :: Apps for phones. It suits you if your users have a phone and no laptop.
~DevOps, testing or AI :: Other good paths. Each has its own map here.
# Get hired | Show it, do not only say it.
! Write a one-page CV, clean up three projects, and send ten applications you chose with care. | You can talk about one project for ten minutes, including what went wrong.
Portfolio of three :: Three finished projects beat ten started ones. Write what each one taught you.
Reading other people's code :: Fix one small bug in an open project. It is close to the real job. @ https://opensource.guide/how-to-contribute/
Technical interviews :: Practise talking while you solve. They want to hear how you think.
English for work :: Most documents and many remote jobs are in English. Read and write a little every day.
= frontend
# The page | Build a page by hand, with no tools.
! Copy a simple page you like, by hand, with only HTML and CSS. Then make it work on a phone. | Your page looks right on a small phone and a wide screen, and no line of it is a mystery to you.
HTML :: The words and structure of a page. Use the right tag for each thing: headings, lists, buttons, forms. @ https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Structuring_content
CSS basics :: Colour, spacing, type and the box model. Most layout trouble starts with the box model. @ https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/Styling_basics
Flexbox and grid :: The two layout tools. Flexbox for a row or a column, grid for both at once. @ https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout
Small screens first :: Design for a cheap phone on slow data, then let the page grow.
# JavaScript | Make the page answer people.
! Build a to-do list that still has its items after you close the browser. | You can read a stranger's short script and say what each part does.
The language :: Values, functions, arrays and objects, before any framework. @ https://javascript.info/
Changing the page :: Find an element, change it, and react to a click or a key.
Fetching data :: Ask a server for data, show that it is loading, and show it well when it fails.
Async and promises :: Things that finish later. This is where most beginners get stuck, so go slowly.
~Browser storage :: Keep small things in the browser, so they are still there tomorrow.
# Good for everyone | Works for people unlike you.
! Use your own page for ten minutes with only the keyboard, then with a screen reader. Fix what stopped you. | A free accessibility checker finds no serious problem on your page.
Accessibility :: Use it with only a keyboard. Then with a screen reader. Fix what stops you. @ https://www.w3.org/WAI/fundamentals/accessibility-intro/
Colour and contrast :: Text must be easy to read in the sun and for people with weak sight.
Forms that help :: Clear labels, errors beside the field, and nothing lost when something fails.
~More than one language :: Plan for Arabic, Chinese and long German words before you need them.
# Tools of the job | What a team expects you to know.
! Rebuild your to-do list with Git, a package manager and one automatic check that runs on every push. | You can join a project, install it and make a small change in one afternoon.
Git and pull requests :: Small changes, clear messages, and calm answers to review. @ https://git-scm.com/book/en/v2
npm and packages :: Use other people's code, and know what you let in.
Developer tools in the browser :: Look at any page's layout, network and errors. Learn it early.
TypeScript :: JavaScript that tells you about mistakes before your users do. @ https://www.typescriptlang.org/docs/handbook/intro.html
# A framework | Build large pages from small parts.
! Build a small shop with a list, a product page and a basket, using one framework. | You can explain when a piece of the page draws itself again, and stop it when it should not.
React, Vue or Svelte :: Learn one. The ideas carry over to the others. React has the most jobs. @ https://react.dev/learn
Components and state :: Split the page into parts, and keep each fact in only one place.
Pages and routes :: Move between pages without losing what the person was doing.
~Rendering on the server :: Send a ready page first, so slow phones see something at once.
~A styling system :: Tailwind, CSS modules or a design system. Choose one and be consistent.
# Quick and safe | The part that separates good from fine.
! Measure your shop on a slow connection. Make the first page load twice as fast. | You can show the numbers before and after, and you have tests for the basket.
Speed :: Measure on a slow phone. Smaller images and less JavaScript fix most of it. @ https://web.dev/learn/performance
Testing :: Check what a person does: type, click, see the result.
Security in the browser :: Know how a page is attacked through text a user typed, and how to stop it.
Being found :: Clear titles, real links and quick pages help search engines and people.
# Get hired | Proof that you can finish.
! Put three finished projects on one simple page of your own, each with a short story. | A stranger understands what you do within thirty seconds of opening your page.
Copy, then create :: Rebuild two pages you admire to learn. Then design your own for the portfolio.
A live portfolio :: Three projects people can open, each with a short story of a problem you solved.
Working with designers :: Read a design file, ask about empty and error states, and suggest simpler ways.
= backend
# Foundations | Know what a server does.
! Write a small server that answers one question, such as today's date, and call it from the terminal. | You can say what happened from the request to the answer, and what each status code means.
HTTP :: Requests, responses, methods and status codes. Everything else sits on this. @ https://developer.mozilla.org/en-US/docs/Web/HTTP
Linux basics :: Most servers run it. Files, permissions, processes and logs are enough to start.
One server language :: Python, JavaScript, Java, Go, C# or PHP. Look at which one is hiring near you.
Git :: Every change saved, explained and easy to undo. @ https://git-scm.com/book/en/v2
# Databases | Keep data true.
! Design a database for a library: books, readers and loans. Fill it and ask it five questions. | Two people can borrow the last book at the same moment and your data stays right.
SQL :: Queries, joins and grouping. Use a real data set and ask it real questions. @ https://www.postgresql.org/docs/current/tutorial.html
Designing tables :: Keys, links between tables, and not storing the same fact twice.
Transactions :: Several changes that must all happen, or none. Think of moving money between two accounts.
Indexes :: Why some questions are slow, and how to read the database's own explanation.
~Databases without SQL :: Documents, keys and values. Useful sometimes, and often chosen too early.
# Building an API | Other programs can depend on you.
! Build an API for the library with sign-up, search and borrowing, and write down how to use it. | A friend can use your API from your notes alone.
REST design :: Clear addresses, the right method, and answers that look the same every time.
Checking input :: Treat everything that arrives as wrong until you have checked it.
Signing in :: Sessions or tokens, hashed passwords, and a safe way to reset them. @ https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
Who may do what :: Check permission on the server for every request, not only by hiding a button.
~GraphQL :: One address where the client asks for exactly what it needs.
# Keep it safe | Someone will try.
! Try to break into your own API: wrong passwords, other people's data, strange input. Fix each hole. | You can explain how you keep passwords, and why nobody can read another reader's loans.
Common attacks :: Injection, broken access and leaked secrets. Learn each by breaking your own app. @ https://owasp.org/www-project-top-ten/
Secrets :: Keys stay out of code and out of Git. If one leaks, replace it that day.
Rate limits :: Stop one person, or one mistake, from using up everything.
Backups :: A backup you never restored is a hope. Practise the restore.
# Keep it running | It works at three in the morning.
! Put it online with logs, a backup and an alert. Then switch it off by surprise and bring it back. | You have restored your data from a backup at least once.
Testing :: Test the rules of the business first, then the paths people use most.
Logs and alerts :: Write down what happened, so you can find out why, and be told before users tell you.
Caching :: Remember an expensive answer for a while. Then learn how to forget it at the right time.
Background jobs :: Send the email later, so the person does not wait.
Containers :: Package the app so it runs the same everywhere. @ https://docs.docker.com/get-started/
# Growing | More people, same calm.
! Send your API a thousand requests at once. Find the slowest part and fix only that. | You can show with numbers what was slow and what your change did.
Deploying :: Automatic tests, then release, with one step to go back.
System design :: Draw how the parts talk to each other, and say what happens when one stops.
Queues and events :: Let parts of a system tell each other things without waiting.
~Microservices :: Many small servers in place of one. Know the costs before you want it.
# Get hired | Show the parts nobody sees.
! Draw your system on one page and write why you chose each part. | You can defend one choice you made, and name one you would change.
A project with real rules :: Bookings, payments or stock. Write about one hard decision and what you gave up.
Explaining a design :: Practise drawing a system on paper in ten minutes, out loud.
Reading a slow query :: Bring a story of something you made quicker, with the numbers.
= mobile
# Before the app | Know the phone and the person.
! Watch three people use an app you like. Write down each time their thumb stops. | You can say what a phone app must do differently from a website.
One language first :: Kotlin for Android, Swift for iPhone, or Dart or JavaScript for both.
How apps differ from sites :: Small screens, lost signal, low battery and a store that checks your work.
Design rules of each system :: Google and Apple both publish them for free. People expect apps to follow them. @ https://m3.material.io/
Git :: Save every step, on a branch. @ https://git-scm.com/book/en/v2
# Choose a way | One is enough to start.
! Build the same tiny counter app in two tools, then choose one and stop looking back. | Your app runs on a real phone, not only on the computer.
Android with Kotlin :: Android is the most used phone system in most of the world. @ https://developer.android.com/courses
iPhone with Swift :: You need a Mac. It pays well in some countries. @ https://developer.apple.com/swiftui/
Flutter :: One code base for both, in a language called Dart. @ https://docs.flutter.dev/
React Native :: One code base for both, for people who know JavaScript. @ https://reactnative.dev/docs/getting-started
# Build screens | Clear on a small screen.
! Build three screens for a habit tracker: a list, a new habit, and one habit's history. | Someone over fifty can add a habit without asking you anything.
Layouts and lists :: Long lists that scroll smoothly on a cheap phone.
Moving between screens :: Back must always do what the person expects.
Forms and the keyboard :: The keyboard covers half the screen. Plan for it.
State :: Keep what the person typed when the phone turns or a call comes in.
# Data and no signal | Works on the bus.
! Make your tracker work with no signal, and send its data when the signal returns. | You can switch to flight mode in the middle of using it and lose nothing.
Calling an API :: Load, wait, fail and try again, each with its own screen.
Saving on the phone :: Keep data on the device, so the app opens with something to show.
Working offline :: Let people carry on, then send the changes when the signal returns.
~Push messages :: Useful when rare. People delete apps that shout.
# Use the phone | What a website finds harder.
! Add one thing only a phone can do: a photo, a reminder or a place. | Your app asks for permission at the moment it makes sense, and works if the answer is no.
Camera and photos :: Take, shrink and upload a picture on slow data.
Location and maps :: Ask only when you need it, and say why.
Permissions :: Ask at the moment it makes sense, and work without it when someone says no.
~Payments :: Learn the local ones, and each store's rules about them.
# Ready for people | Small, quick and safe.
! Test it on the oldest phone you can borrow. Fix what is slow. | It opens in under three seconds on that old phone and has not crashed in a week.
Testing on real phones :: Borrow three old ones. The simulator is too kind.
App size and battery :: Every megabyte costs your user money.
Keeping data safe :: Use the phone's own safe storage for tokens, never plain files.
Crash reports :: Know about a crash before the one-star review.
# Publish | In the store, with real users.
! Publish it, even to ten testers, and answer the first comment. | A person you have never met has it on their phone.
Store rules :: Read them before you build, not after you are refused. @ https://play.google.com/about/developer-content-policy/
Listing and pictures :: Say what it does in one line. Show the best screen first.
Updates :: Release small changes often, and to a few people first.
Portfolio :: One app in a store, with a hundred real users, is a strong application.
= devops
# Foundations | Comfortable on a server with no screen.
! Rent or borrow a small Linux computer and use it only through the terminal for two weeks. | You can find out why a service will not start by reading its logs.
Linux :: Files, users, services and logs. Use it as your own computer for a month.
Shell scripts :: Turn anything you do three times into a script.
Networks :: Addresses, ports, DNS and firewalls. Most outages have one of these inside. @ https://www.cloudflare.com/learning/
One scripting language :: Python or Go, for the jobs a shell script cannot do well.
Git :: Everything is kept in it, servers included. @ https://git-scm.com/book/en/v2
# Build and release | A change reaches users without fear.
! Make a project test itself and go online each time you push. | You can release on a Friday afternoon without worry, and undo it in five minutes.
Automatic builds :: Every change is built and tested by a machine, not by memory. @ https://docs.github.com/en/actions
Containers :: Package an app with everything it needs. @ https://docs.docker.com/get-started/
Release and go back :: Plan how to undo it before you release it.
Storing builds safely :: Know exactly what is running, and where it came from.
# The cloud | Rent only what you need.
! Put a small site in one cloud, with a spending limit and an alert on day one. | You can explain every line of the bill.
One provider :: AWS, Azure or Google Cloud. Learn one well. The ideas are alike.
Computers, storage and networks :: The three things you rent in every cloud.
Access rules :: Give each person and program the least it needs.
Cost :: Set a limit and an alert on the first day. Surprise bills are common.
# Servers as code | Rebuild everything from a file.
! Delete the whole site and build it again from files with one command. | Nobody, you included, changes anything by hand any more.
Terraform or similar :: Describe what you want, and let the tool create it. @ https://developer.hashicorp.com/terraform/tutorials
Setting up machines :: Tools such as Ansible make a hundred servers the same.
Secrets :: Keep passwords in a safe made for them, never in the code.
~Many places at once :: Run in two regions, and learn what it really costs.
# Containers at scale | When one machine is not enough.
! Run your app in several copies, kill one, and watch it come back. | You can say when a cluster is worth its trouble, and when it is not.
Kubernetes basics :: Pods, services and deployments. Learn it after Docker, not before. @ https://kubernetes.io/docs/tutorials/kubernetes-basics/
Health checks :: Let the system see that something is ill and replace it.
~Helm and packages :: Install large things with a few settings.
~Service meshes :: For large companies. Know the word, and wait.
# See and answer | Find it before the customer does.
! Build one screen that shows if your app is healthy. Break something and see how long you take to notice. | You have written an honest page about a failure, with no blame in it.
Measuring :: Choose a few numbers that show whether users are happy.
Logs in one place :: Search everything from one screen when it is late and you are tired.
Alerts that matter :: If nobody needs to act, it should not wake anyone.
After an outage :: Write what happened without blame, and fix one cause. @ https://sre.google/books/
# Get hired | Show a system, not a list of tools.
! Write up your system with a drawing, its cost and one failure you survived. | You can answer "tell me about an outage" with a true story.
A home lab :: One old computer, an app, monitoring and automatic releases.
One certificate :: A cloud provider's first certificate helps when you have no experience yet.
Working with developers :: The job is helping others ship. Ask what slows them down.
= testing
# What quality means | Think about how things break.
! Choose an app you use every day and write down twenty ways it could go wrong. | You can say which three of the twenty would hurt people most.
Why software fails :: Missing cases, wrong guesses and changes nobody checked.
Reading requirements :: Find the sentence that can be understood in two ways, before anyone builds it.
How teams work :: Know where testing fits in a two-week cycle.
Web basics :: Enough HTML, HTTP and SQL to see where a problem starts.
# Testing by hand | Find what others miss.
! Test one screen for an hour and write three bug reports that a stranger could repeat. | A developer can fix your bug without asking you one question.
Test cases :: Write steps so clear that a stranger gets the same result.
Edges and limits :: Zero, one, too many, empty, very long, and another alphabet.
Exploring :: Set a timer, choose one area, and try to break it.
Good bug reports :: Steps, what you expected, what happened, and a picture.
Which bug first :: Say how bad it is and how many people it touches.
# A little code | Enough to automate.
! Write a small script that fills in a form and checks the answer. | You can read a failing test and tell if the app or the test is wrong.
One language :: JavaScript or Python are both common in testing.
Git :: Your tests live beside the code. @ https://git-scm.com/book/en/v2
SQL :: Check that what the screen says is what the database holds.
Developer tools in the browser :: See the request that failed, and send it to the developer.
# Automate | Let machines do the boring checks.
! Make ten checks run by themselves each night on a small project. | Your tests fail only when something is really broken.
What to automate :: The checks you repeat on every release. Not everything.
Browser tests :: Playwright, Cypress or Selenium drive a real browser. @ https://playwright.dev/docs/intro
API tests :: Quicker and steadier than going through the screen.
Tests that fail at random :: Find the cause. A test people ignore is worse than none.
Run on every change :: Connect your tests to the team's automatic builds.
# Special kinds | Go deep in one or two.
! Pick one: speed, security, phones or accessibility. Test one real site and write one page. | You can tell a team what to fix first, and why.
Speed under load :: What happens when a thousand people come at once.
Security testing :: Only on systems you have permission to test. @ https://owasp.org/www-project-web-security-testing-guide/
Accessibility testing :: Keyboard, screen reader and contrast.
~Mobile testing :: Old phones, weak signal and low battery.
# Get hired | Show your eye.
! Find real bugs in an open-source project and report them well. | Three of your public reports have been accepted.
Test something real :: Choose a public app, and write a plan and five careful bug reports. Report private problems privately.
A small test project :: Twenty automatic tests with a clear README.
~A certificate :: ISTQB Foundation is well known. Some employers ask for it.
Speaking kindly about bugs :: You are testing the work, not the person.
= ai-engineer
# Foundations | Code first, models second.
! Clean a messy public table with Python and draw three honest charts from it. | You can write a small program without help and explain an average, a spread and a chance.
Python :: The common language of this field. @ https://docs.python.org/3/tutorial/
SQL and data :: Most of the work is finding, cleaning and joining data.
Statistics :: Averages, spread, chance, and how sure you can be.
Linear algebra :: Vectors and matrices. You need the idea more than the hand calculation. @ https://www.khanacademy.org/math/linear-algebra
Git :: For code, and for knowing which version gave which result. @ https://git-scm.com/book/en/v2
# Machine learning | Teach from examples, and test honestly.
! Train a model to predict something small, then beat it with a simple rule if you can. | You keep test data the model has never seen, and you can say why that matters.
Learning from examples :: Predict a number or a class from past cases. @ https://developers.google.com/machine-learning/crash-course
Training and test data :: Keep some data hidden until the end, or you will fool yourself.
Measuring a model :: Being right 99 times in 100 can still be useless when the event is rare.
Simple models first :: Regression and trees are quick, clear and often enough. @ https://scikit-learn.org/stable/getting_started.html
~Preparing features :: Turn raw data into something a model can learn from.
# Neural networks | How modern models learn.
! Teach a small network to tell two kinds of pictures apart, using your own photos. | You can see from a chart when it has stopped learning and started memorising.
How they learn :: Guess, measure the error, adjust a little, repeat.
PyTorch :: Build and train a small network yourself. @ https://docs.pytorch.org/tutorials/beginner/basics/intro.html
Images and text :: Try one of each to see how different they are.
Transformers :: The design behind today's language models. Learn what attention does.
~Computing power :: What a graphics card does, and how to borrow one for free or cheaply.
# Working with language models | Build something useful with one.
! Build a helper that answers questions from ten documents you choose, and shows where each answer came from. | It says "I do not know" when the answer is not there.
Using a model API :: Send text, get text, handle limits, errors and cost.
Clear instructions :: Say the task, the rules and the form of the answer, and give examples.
Answers from your documents :: Find the right pages first, then let the model answer from them.
Tools and agents :: Let a model call your code, with limits on what it may do.
~Fine-tuning :: Change a model with your own examples. Try better instructions first.
# Make it trustworthy | Know when it is wrong.
! Write fifty test questions with right answers and score your helper after each change. | You can show a number that got better, and one case it still gets wrong.
Testing answers :: Keep a set of real questions with good answers, and run it on every change.
Wrong but sure :: Models invent things with confidence. Show sources and let people check.
Fairness :: Test on people and languages the training data forgot.
Privacy and safety :: Know what data you send away, and what a bad user could make it do.
# Run it | From a notebook to a product.
! Put your helper online with a cost limit, logs and a way for people to say an answer is bad. | It has run for two weeks, and you know what one answer costs.
Serving a model :: Put it behind an API and measure how long it takes and what it costs.
Watching it change :: The world moves, and a good model slowly gets worse.
Keeping records :: Which data, which code, which result.
# Get hired | Show results, not only courses.
! Write one page for each project: the problem, the result in numbers, and the limits. | You can explain your best project to someone who has never written code.
A project in a local language :: Many languages have few speech and text tools. Yours may be one.
Competitions :: Good practice, and proof others can see. @ https://www.kaggle.com/learn
Reading papers :: One a week. Say in three sentences what it adds.
Explaining it simply :: The people who pay for it do not speak in formulas.
`;
