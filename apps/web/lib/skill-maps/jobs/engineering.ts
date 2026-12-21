export const ENGINEERING_JOBS = `
@ civil | Civil engineering | civil-engineer:0,1,2 | engineering | 4
path: Civil engineering at a university, then supervised work before a licence.
start: Spend a day on a building site and ask what went wrong last month.
+ Civil engineer [civil-engineer] (Construction Engineer; Urban Infrastructure Engineer) | Plans roads, bridges, water lines and buildings.
+ Structural engineer (Bridge Engineer; Structural Designer) | Makes sure buildings and bridges stand.
! Design one floor of a small house by hand, then in software. | You trust your hand sum enough to doubt the computer.
Load paths :: Follow each kilo down to the ground.
Steel and concrete codes :: Eurocode, ACI or your country's own.
Earthquakes and wind :: Sideways forces break what weight does not.
Analysis software :: ETABS, SAP2000 or similar, checked by hand.
Old structures :: Inspect, judge, strengthen.
+ Geotechnical engineer (Geological Engineer) | Studies the ground that everything stands on.
! Dig a small hole, draw the layers and test the soil in simple ways. | You can say which foundation fits, and why.
Soil testing :: Boreholes, specimens and field tests.
Foundations :: Shallow, deep and what to do in bad ground.
Slopes :: Why hills move after rain.
Tunnels and retaining walls :: Holding the ground back.
Doubt :: You see one part in a million. Design for the rest.
+ Transport and highway engineer (Transportation Engineer; Highway Engineer) | Designs roads and keeps traffic moving.
! Count traffic on one bad road and design a safer crossing. | A child could cross it alone.
Road shape :: Curves, slopes and how far a driver can see.
Pavement layers :: Water is the enemy.
Traffic counts :: Measure before you widen.
Safety :: Crossings, speed and children.
Walking, cycling, buses :: A road moves people, not only cars.
+ Water resources engineer (Environmental Civil Engineer) | Brings clean water in and takes dirty water away.
! Work out how much rain falls on one roof and one street in a year. | You can size a drain and a tank.
Rain and rivers :: How much, how often, how high.
Pipes and pumps :: Pressure, leaks and cost.
Dams and canals :: Water, land and the people downstream.
Cleaning water :: Settle, filter, disinfect.
Floods :: Give the river room.
+ Site engineer | Turns the drawing into the building, day by day.
! Set out a rectangle on the ground with string until both diagonals match. | The builders trust your marks.
Setting out :: Lines and levels, checked twice.
Daily checks :: Steel, concrete, dates.
Safety :: Stop the work when you must.
Quantities :: Order enough, waste little.
Notebook :: Weather, people, problems, photos.
+ Quantity surveyor (Building Surveyor) | Works out what a building costs, and controls it.
! Measure one small building from drawings and price it. | You are within a tenth of a builder's price.
Measuring from drawings :: Every wall, door and nail.
Prices :: Local, current and written down.
Tenders :: Compare offers fairly.
Payments :: Pay for what is done, not promised.
Contracts :: Changes, delays and claims.
+ Land surveyor | Measures land exactly.
! Map one field with tape or GPS, and again a week later. | Both maps agree.
Total station and GPS :: Know how each can be wrong.
Boundaries :: Law, history and two neighbours.
Drones and scans :: Fast, if the control points are good.
Maps :: Coordinates and projections.
Field days :: Sun, dogs and careful notes.

@ mechanical | Mechanical engineering | own | engineering | 4
path: Mechanical engineering at a university, or a technical college with work experience.
start: Take apart one broken machine, find the cause, and put it back together.
# Forces and motion | How things move and break.
! Take a bicycle apart, name each part, and say what force it carries. | You can find the weakest part of a simple machine.
Statics and dynamics :: Forces at rest, and forces in motion.
Calculus :: For anything that changes.
Strength of materials :: Bend, stretch, twist, break.
Measuring :: Calipers, gauges and honest numbers.
# Heat and flow | Engines, pumps and fridges.
! Measure how fast hot water cools in three cups, and explain it. | You can work out the flow through a simple pipe.
Heat and energy :: Why no engine is perfect.
Liquids and gases :: Pipes, pumps and wings.
Machine parts :: Gears, bearings, shafts and bolts.
Materials :: Which metal, plastic or fibre, and why.
# Design and make | From screen to metal.
! Draw one part in CAD, print or cut it, and fix what does not fit. | Your second version fits the first time.
CAD :: SolidWorks, Fusion or FreeCAD, which is free.
Workshop :: Cut, drill, turn and weld something yourself.
Tolerances :: How exact is exact enough?
Simulation :: Helpful, and wrong if you feed it badly.
# Get the job | Show things you built.
! Show two machines you built or repaired, with photos of the failures. | You can explain one design choice with numbers.
A built project :: A pump, a bike, a solar cooker. With photos.
Internship :: Factories, garages, power plants.
Student teams :: Racing cars, robots and drones teach a lot.
Licence :: Needed to sign designs in many countries.
+ Mechanical engineer (Thermal Engineer; Product Design Engineer) | Designs machines and the parts inside them.
! Design a small lifting tool, with drawings and a safety margin. | Somebody else built it from your drawings.
From need to drawing :: What must it do, for how long, at what price?
Testing to failure :: Break it on purpose, in safety.
Cooling and heating :: Most machines die of heat.
Design for making :: Fewer parts, easier to build.
Standards :: Use the bolt that already exists.
+ Automotive engineer | Designs and improves cars, buses and trucks.
! Service one car with a mechanic and list how each system fails. | You can find a fault from its sound and its data.
Engines and motors :: Petrol, diesel, hybrid and electric.
Batteries :: Range, heat, life and safety.
Brakes and steering :: Where failure is not allowed.
Crash safety :: Protect the people, sacrifice the car.
Car electronics :: Dozens of small computers that talk.
+ Manufacturing engineer (Manufacturing Systems Engineer; Industrial Engineer) | Makes factories quicker, safer and better.
! Time a small production job and move the tables to make it faster. | You made more with fewer mistakes.
How things are made :: Casting, moulding, cutting, printing.
Factory layout :: Less walking, less waiting.
Lean and Six Sigma :: Less waste, less variation.
Robots on the line :: Where they help, and where people are better.
Cost of one piece :: Seconds and grams become millions.
+ HVAC engineer | Keeps buildings cool, warm and full of fresh air.
! Work out the cooling one room needs from sun, people and walls. | Your number is close to a professional's.
Heat loads :: Sun, people and machines.
Ducts and pipes :: The right size, quietly.
Refrigerants :: How they work and how they harm the air.
Hospitals and labs :: Clean air saves lives.
Energy use :: Half of a building's bill can be yours to cut.
+ Mechatronics and robotics engineer (Mechatronics Engineer; Robotics Engineer; Industrial Automation Engineer) | Joins mechanics, electronics and code.
! Build a small robot that follows a line. | It still works when you change the light and the floor.
Motors and sensors :: Move, measure, correct.
Control :: Smooth, exact and stable.
PLC and ROS :: One for factories, one for robots.
Building a robot :: Small, cheap, working.
Safe around people :: Slow, soft, with a stop button.
+ Maintenance engineer | Keeps machines working and stops them failing.
! Write a care plan for one machine and follow it for two months. | It stopped less often, and you can prove it.
Planned care :: Before it breaks, not after.
Listening to machines :: Heat, noise and vibration warn you.
Finding the real cause :: The broken part is often the victim.
Spare parts :: The one you lack stops everything.
Lock and tag :: Nobody starts it while hands are inside.

@ electrical | Electrical and electronic engineering | electrical-engineer:0,1,2 | engineering | 4
path: Electrical or electronic engineering at a university.
start: Build a simple circuit or a small solar lamp, and measure it.
+ Electrical engineer [electrical-engineer] (Electrical Design Engineer) | Designs and runs power and electronic systems.
+ Power systems engineer | Moves electricity from the plant to the plug.
! Study one power cut near you: what failed first, and what followed. | You can draw the protection that should have stopped it.
Grids :: Balance, every second.
Transformers and lines :: Losses, limits and faults.
Protection :: Cut the fault, save the rest.
Solar and wind on the grid :: They come and go. Plan for it.
Grid software :: ETAP or PowerFactory studies.
+ Electronics engineer (Semiconductor Engineer; Microelectronics Engineer) | Designs circuits, boards and chips.
! Design a small board, order it, and solder it. | It works, or you found out why it does not.
Analogue and digital :: The real world, and ones and zeros.
Board design :: KiCad is free and good.
Chips :: How a transistor is made and used.
Noise :: The signal you did not ask for.
Finding faults :: Scope, meter, patience.
+ Control and instrumentation engineer (Control Systems Engineer; Instrumentation Engineer; Signal Processing Engineer) | Makes machines and plants measure and correct themselves.
! Hold water in a tank at one level with a sensor and a valve. | It settles without swinging up and down.
Feedback :: Measure, compare, correct.
Sensors :: What each one can and cannot see.
PLC and SCADA :: The brain and the screen of a plant.
Signals :: Clean them before you trust them.
Fail-safe :: When it breaks, it must break safely.
+ Renewable energy engineer [energy-specialist] (Renewable Energy Specialist; Energy Specialist) | Brings power from water, sun and wind.

@ chemical | Chemical and materials engineering | own | engineering | 4
path: Chemical, materials or petroleum engineering at a university.
start: Follow one product near you, such as soap or cement, from raw material to shop.
# Chemistry and numbers | The base.
! Balance what goes in and comes out when you boil salt water. | Nothing is missing from your sums.
Chemistry :: Reactions, speed and balance.
Mass and energy balance :: What goes in must come out.
Calculus :: For things that change along a pipe.
Lab habits :: Label, measure, protect your eyes.
# The plant | Many small steps, one product.
! Draw the steps of making soap, milk powder or fuel. | You can explain each tank and pipe on a simple drawing.
Flow and heat :: Pumps, pipes and exchangers.
Separating :: Distil, filter, dry.
Reactors :: Where it happens, and where it can run away.
Drawings :: Read a process diagram like a map.
# Safety | One mistake can reach a town.
! Read the report of one famous plant accident and mark each missed chance. | You ask "what if?" before you open anything.
Dangers :: Fire, pressure, poison.
HAZOP :: Ask "what if" about each pipe.
Environment :: Air, water and waste rules.
Past accidents :: Read about Bhopal. Never forget it.
# Get the job | In a plant or an office.
! Do one term in a plant, a lab or a water works. | You can describe one problem you helped to solve.
Simulation software :: Aspen, or the free DWSIM.
Internship :: Water, food, cement, medicine or oil.
Shift work :: Operators will teach you the real plant.
A sector :: Each has its own rules. Choose one and go deep.
+ Process engineer (Refinery Engineer; Environmental Process Engineer) | Designs and improves plants that make things.
! Take one step of a process and find where energy or material is lost. | You can show the saving in money.
Finding the narrow step :: The slowest one sets the pace.
Saving energy :: Use the heat you throw away.
From small to large :: A litre behaves differently from a tank.
Starting and stopping :: The most dangerous hours.
Treating waste :: Before it leaves the gate.
+ Petroleum engineer | Brings oil and gas out of the ground.
! Follow one field from the first well to closing it, on two pages. | You can explain pressure, flow and the danger in each.
Rock and fluid :: What is there, and will it flow?
Drilling :: Deep, costly and never boring.
Production :: Keep it flowing safely for years.
Closing wells :: Leave the land safe.
Skills that move :: Underground heat and carbon storage need them too.
+ Pharmaceutical engineer (Biochemical Engineer) | Makes medicines safely, by the million.
! Learn the clean-room rules and write each step of one simple medicine. | Someone could check every step from your papers.
Clean rooms :: You are the dirtiest thing in there.
Growing cells :: Food, air and the right heat.
Good manufacturing rules :: Written, followed, proven.
Checking a process :: The same, every single time.
Growing production :: From flask to factory.
+ Materials engineer | Chooses and invents what things are made of.
! Bend, heat and break five materials safely, and compare them. | You can choose a material for a job and say what will end its life.
Metals, plastics, ceramics :: And why each one breaks.
Microscopes :: The secret is in the grain.
Heat treatment :: Same metal, new character.
Corrosion :: Rust costs countries billions.
Recycling :: Design it to be used again.
+ Food process engineer | Makes food safely, in large amounts.
! Scale one kitchen recipe up to a hundred litres on paper. | It stays safe and tastes the same.
Heating and cooling :: Kill the germs, keep the taste.
Drying, milling, mixing :: Big machines, small details.
Hygiene by design :: No corner that cannot be cleaned.
Packaging lines :: Fast, sealed and labelled.
Food safety plans :: HACCP on every line.

@ special-engineering | Aerospace, medical and other engineering | own | engineering | 4
path: An engineering degree in the field, or a general one followed by a master's.
start: Join a student project, a club or an open design in the field you like.
# Engineering base | The same for all.
! Do one project that needs mathematics, drawing and code together. | You can learn a new tool in two weeks.
Mathematics :: Calculus, algebra and statistics.
Physics :: Forces, heat, waves and electricity.
Programming :: Python or MATLAB.
CAD :: Draw it so someone can make it.
# Think in systems | Parts that must work together.
! Draw one machine as boxes and arrows, with what each needs from the others. | You can say what fails if one box stops.
Requirements :: What must it do, and never do?
Risk :: What fails, how badly, how often?
Testing :: Small, then full, then real.
Documents :: In these fields, no paper means no flight.
# Work in teams | Nobody builds a plane alone.
! Join a student team that builds something real. | You finished your part and helped another person with theirs.
Reviews :: Let others find your mistake.
Standards :: Each field has thick books of them.
Ethics :: Say so when it is not safe.
English :: Most manuals are written in it.
# Get in | Projects open doors.
! Write to ten companies in your field with one project to show. | You had two real talks about work.
A student team :: Rockets, boats, prosthetics, drones.
Internship :: Apply to small suppliers too.
Master's degree :: Common, and often funded.
Security rules :: Some jobs are only for citizens. Check early.
+ Aerospace engineer (Aerospace Mechanical Engineer) | Designs aircraft, drones and spacecraft.
! Build a glider and change one thing for each of ten flights. | You can say which change helped, and why.
Lift and drag :: Why it flies.
Light structures :: Every gram is paid for.
Engines and rockets :: Push, heat and noise.
Flight control :: Stay steady when the wind does not.
Certification :: Proving it is safe takes longer than building it.
+ Biomedical engineer | Makes devices that help doctors and patients.
! Spend a day in a hospital and list tools that annoy the staff. | You made one simple model that they would try.
The body :: Enough anatomy to talk with a surgeon.
Sensors and signals :: Heart, brain and breath as data.
Safe materials :: That the body accepts.
Medical device rules :: Different in each region, strict in all.
Hospital equipment :: Repair and train. In many countries this is the greatest need.
+ Nuclear engineer | Works with the energy inside the atom.
! Study how one kind of reactor is cooled when the power is lost. | You can explain radiation dose without fear and without hiding risk.
Radiation :: What it is, and how to be protected.
Reactors :: Heat, control and cooling.
Safety culture :: Anyone may stop the work.
Medicine :: Isotopes find and treat cancer.
Waste :: Think in thousands of years.
+ Marine engineer | Designs ships and keeps their engines running.
! Learn a ship's engine room from drawings, then visit one. | You can list what to check before leaving harbour.
How ships float :: Balance, waves and load.
Ship engines :: As tall as a house.
Rules of the sea :: International, and checked in each port.
Salt :: It eats everything.
Life on board :: Months away, then months at home.
+ Mining engineer | Takes minerals out safely, and restores the land.
! Plan the steps to open a small quarry, and to close it well. | Everyone goes home, and the land can be used again.
Rock :: Strong, cracked or waiting to fall.
Mine design :: Open or underground?
Air and water :: Bring one in, pump one out.
Explosives :: Only with licence and discipline.
After the mine :: Plan the closing before the opening.
+ Agricultural engineer | Brings machines, water and energy to farms.
! Design water for half a hectare with pipes, a pump and a cost. | A farmer can repair it without you.
Soil and water :: Irrigate without wasting or salting.
Farm machines :: Small ones for small farms.
Storage :: A third of food is lost after harvest in some places.
Sensors and drones :: Help the farmer see.
Asking farmers :: They will find the weak point in a day.
+ Environmental engineer | Cleans water, air and land.
! Build a small sand filter and test the water before and after. | You know what it removes and what it does not.
Water treatment :: Dirty in, safe out.
Air pollution :: Measure, model, filter.
Waste :: Less first, then reuse, then bury well.
Polluted land :: Find it, contain it, clean it.
Permits :: Know the law better than the factory does.
`;
