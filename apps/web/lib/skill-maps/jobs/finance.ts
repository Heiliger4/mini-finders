export const FINANCE = `
@ finance | Finance and investment | own | business | 4
path: A degree in finance, economics, accounting or mathematics.
start: Read one company's yearly report and write one page on how it earns money.
# Accounts | The language of money.
! Read the yearly report of a company you use, and find five numbers. | You can say in plain words if it is healthy.
Three statements :: Owned, earned, and where the cash went.
Ratios :: Compare a company with itself and with others.
Yearly reports :: Read the notes at the back. Problems hide there.
Excel :: Quick, neat and with no typed totals.
# Value | What is it worth?
! Work out what one small company is worth in two ways. | You can say why the answers differ.
Money and time :: Ten today is more than ten next year.
Valuing a company :: From its cash, and from similar ones.
Risk and return :: No free lunch, but some bad ones.
Models :: Clear inputs, checked results.
# Markets | Where money meets.
! Follow one share, one bond and one currency for eight weeks, on paper only. | You can explain a move without pretending you saw it coming.
Shares and bonds :: Owning, and lending.
Economy :: Interest, prices and currencies.
Daily reading :: One good financial paper, each morning.
Rules and ethics :: Inside knowledge ends careers.
# Get in | It is competitive.
! Practise twenty interview questions and one timed test a week. | You can talk through one deal or company for ten minutes.
Internship :: Apply early. Dates come a year ahead.
CFA or similar :: Respected all over the world. Three hard exams.
Interviews :: Accounts, valuation and "why this?"
A view :: Bring one investment idea you can defend.
+ Financial analyst (Corporate Finance Analyst; Treasury Analyst) | Helps a company understand and plan its money.
! Build a forecast for one company with three cases. | You know which two numbers matter most.
Budgets and forecasts :: What will happen if nothing changes?
Explaining differences :: Why is it not as planned?
Investment choices :: Which project returns more?
Cash :: Enough each day, not too much asleep.
Partners in other teams :: Explain numbers without jargon.
+ Investment banker (Investment Banking Associate) | Helps companies raise money, buy and sell.
! Make a full short book on one possible deal, by a hard deadline. | No number on page nine disagrees with page two.
Deal models :: Built at night, right in the morning.
Mergers :: Who pays, who gains, what breaks.
Pitch books :: Perfect pages, no mistakes.
Going public :: Steps, rules and prices.
Long hours :: Know this, and decide with open eyes.
+ Investment analyst (Equity Research Analyst; Fixed Income Analyst) | Studies companies and bonds to judge their worth.
! Write a two-page view on one share, with what would prove you wrong. | You checked it six months later and learned something.
Industry study :: How the whole sector earns.
Talking to companies :: Ask what they avoid saying.
Forecasts :: And what would prove you wrong.
Bonds :: Will they pay, and what if rates rise?
Reports :: Buy, hold or sell, with reasons.
+ Portfolio and asset manager (Asset Manager; Portfolio Manager) | Invests other people's money.
! Run a pretend portfolio for a year with written rules. | You kept the rules when it hurt.
Spreading risk :: Not all in one place.
Choosing :: A clear method, followed on bad days too.
Measuring results :: Against a fair comparison.
Calm :: Others panic. You have a plan.
Duty :: It is not your money.
+ Financial adviser (Financial Planner; Financial Advisor; Wealth Manager; Private Banking Specialist) | Helps families plan their money and future.
! Help one family make a plan, starting with debt and a safety fund. | They understand it and know every fee.
Listening :: Children, home, old age, fear.
Plans :: Safety first, then growth.
Tax and pensions :: The local rules matter most.
Plain words :: If they do not understand it, do not sell it.
Licence :: Needed in most countries.
+ Credit and risk analyst (Credit Analyst; Risk Analyst) | Decides how likely money is to be lost.
! Decide on ten old loan cases, then see which were repaid. | You can say what you missed.
Reading borrowers :: Can they pay on a bad day?
Scoring models :: Useful, and sometimes unfair. Check.
Stress tests :: What if prices double?
Limits :: Set them on calm days.
Clear memos :: Yes or no, and why.
+ Finance director (Financial Controller; Chief Financial Officer) | Leads all the money work in an organisation.
! Plan the cash of one organisation for thirteen weeks. | You could warn the board two months early.
Closing the books :: Right, and on time, each month.
Controls :: No one person can pay alone.
Strategy :: Say what the company can afford to try.
Banks and investors :: No surprises.
Leading teams :: Accountants need a leader too.

@ accounting | Accounting | accountant:0,1,2 | business | 4
path: Accounting and finance, then a professional exam such as ACCA or CPA.
start: Keep full accounts for a small shop for one month.
+ Accountant [accountant] (Financial Accountant; Accounting Manager) | Keeps money records true and taxes right.
+ Bookkeeper | Records each payment, every day.
! Keep one small business's books for three months without a gap. | The bank and the books agree every month.
Double entry :: Each payment has two sides.
Software :: QuickBooks, Xero, Sage or the local one.
Matching the bank :: Every month, to the last coin.
Bills and invoices :: Who owes, since when?
Working for many clients :: A clear day for each.
+ Auditor (Internal Auditor; External Auditor) | Checks that the numbers and the rules are true.
! Test twenty entries and write what proof you saw for each. | You asked a hard question and stayed polite.
Planning :: Look where mistakes would hurt most.
Sampling :: Enough to be sure, not everything.
Evidence :: See it, count it, confirm it.
Doubting politely :: Trust, and ask for the paper.
Reports :: What is wrong, why, and what to do.
+ Tax specialist (Tax Accountant; Tax Consultant) | Helps people and companies pay the right tax.
! Prepare one simple return with a qualified person, and explain each line. | The client pays what is due, and not more.
The law :: It changes every year. So must you.
Business taxes :: Profit, sales, wages.
Across borders :: Two countries, one income.
Planning :: Legal and honest, on time.
Disputes :: Calm letters with proof.
+ Cost and management accountant (Management Accountant; Cost Accountant) | Shows managers what things truly cost.
! Find the true cost of three products in one workshop. | One product was losing money, and now they know.
Costing :: Materials, time and the hidden part.
Break-even :: How many must we sell?
Budgets :: With each department, not for them.
Decisions :: Make or buy? Keep or close?
CIMA or CMA :: The exams made for this work.
+ Forensic accountant | Follows the money when someone has cheated.
! Study one famous fraud and draw how the money moved. | You can spot three warning signs in a normal set of books.
Usual tricks :: False suppliers, false staff, false sales.
Data tests :: Patterns that honest numbers do not have.
Interviews :: Quiet questions, long silences.
Evidence :: Safe, copied and listed.
In court :: Explain it to people who hate numbers.

@ economics | Economics | economist:0,1,2 | business | 4 | m
path: Economics at a university. A master's is expected for research.
start: Record the price of ten goods for two months and explain what moved.
+ Economist [economist] (Macroeconomist; Microeconomist; Economic Researcher; Financial Economist; International Economist) | Explains how prices, jobs and policy affect people.
+ Development economist | Studies why some places are poor and what helps.
! Compare two programmes with the same goal and find which one helped more. | You can say for whom, and for how much.
Poverty :: More than income. Learn how it is measured.
Fair trials :: Compare villages with and without the project.
Field surveys :: Good questions, trained people, honest data.
Institutions :: Courts, land rights and trust.
Working with governments :: Useful, timely and short.
+ Behavioural economist | Studies how people really decide.
! Change one message or form and test both on real people, with permission. | You can show the difference was not luck.
Mistakes we share :: Habit, fear of loss, following others.
Small nudges :: Change the form, change the result.
Experiments :: In the lab, then in life.
Ethics :: Help people choose. Do not trick them.
Psychology :: Read both fields.
+ Econometrician | Builds methods that find cause in messy data.
! Repeat the main table of one published paper from its data. | You know why your numbers differ, if they do.
Statistics theory :: Deep and exact.
Natural experiments :: A new law, a border, a lottery.
Data over time :: Trends, seasons and shocks.
Code :: R, Stata, Python or Julia.
Saying what you assumed :: Before others find it.

@ banking | Banking and insurance | bank-officer:0,1,3 | business | 4
path: Economics, finance, mathematics or management.
start: Help someone compare two loans and write down the true cost of each.
+ Bank officer [bank-officer] (Banking Officer) | Helps people and companies save, borrow and pay.
+ Loan officer (Credit Officer) | Decides who can borrow, and how much.
! Visit five small businesses and write if and how you would lend. | You can say no and leave them with a plan.
Interviews :: What for, how will you pay, what if it fails?
Checking income :: Papers, bank records and a visit.
Security :: What backs the loan, and can it be sold?
Clear terms :: Say the total cost out loud.
Late payers :: Call early, with a plan.
+ Relationship manager | Looks after a bank's larger customers.
! Learn everything about three clients' businesses before you offer a thing. | They call you before they decide.
Knowing the business :: Visit, ask, remember.
Whole picture :: Loans, payments, staff and family.
Inside the bank :: Find the person who can say yes.
Bad news :: From you first, not by letter.
New customers :: Good service brings them.
+ Actuary | Uses mathematics to price risk for insurance and pensions.
! Pass the first exam and price a simple insurance with real life tables. | You can explain your price to someone who hates mathematics.
Probability :: Your daily bread.
Professional exams :: Many, hard and worth it. You work while you study.
Life and health tables :: How long, how likely?
Programming :: R, Python and careful spreadsheets.
Explaining doubt :: To people who want one number.
+ Insurance underwriter (Insurance Analyst; Insurance Risk Manager) | Decides what to insure, and at what price.
! Take ten cases and choose: accept, change the price, or refuse. | You treat the same case the same way twice.
Judging risk :: The house, the driver, the ship.
Policy words :: One word can cost millions.
Pricing :: Enough to pay claims, low enough to sell.
Exclusions :: Say clearly what is not covered.
Large risks :: Share them with other insurers.
+ Claims analyst | Decides what insurance should pay after a loss.
! Work through five claims from first call to payment. | You were quick with the honest, and careful with the strange.
First call :: Someone is having a bad day. Be kind.
Checking facts :: Photos, reports, visits.
Reading the policy :: What was promised?
Fraud signs :: Notice, prove, never assume.
Paying quickly :: That is why people buy insurance.
`;
