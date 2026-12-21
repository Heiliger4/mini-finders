export const HEALTH_JOBS = `
@ medicine | Medicine | doctor:0,1,2,3 | health | 6 | m
path: Medical school, a year or more as an intern, then three to six years of specialising.
start: Volunteer at a clinic, and ask a doctor about the worst part of the week.
+ Doctor [doctor] (General Practitioner; Family Medicine Doctor) | Finds out what is wrong and treats it.
+ Internal medicine doctor (Endocrinologist; Gastroenterologist) | Treats adults with illnesses of the inner organs.
! Take one patient with three illnesses and make a single plan with your senior. | The list of medicines got shorter, not longer.
Many illnesses at once :: Treat the person, not five separate parts.
Diabetes and hormones :: Slow diseases that need long friendships.
Stomach and liver :: Looking inside with a camera.
Reading tests together :: One number rarely tells the truth.
Fewer tablets :: Sometimes the best change is to stop one.
+ Cardiologist | Looks after hearts.
! Read a hundred heart tracings in the same order, with answers to check. | You spot the dangerous ones first.
Heart rhythm :: Read an ECG as you read a sentence.
Pictures of the heart :: Echo and scans.
Heart attacks :: Minutes are muscle.
Opening arteries :: Thin wires, steady hands.
Prevention :: Salt, smoke, pressure and walking.
+ Neurologist (Neuroscientist) | Treats the brain and nerves.
! Practise the full nerve exam until it takes ten minutes. | You can point to the place of the problem before the scan.
The exam :: Find the place of the problem with a hammer and a torch.
Stroke :: Act in the first hours.
Epilepsy and headache :: Common, treatable and often hidden.
Brain scans :: Match the picture to the patient.
Long illnesses :: Care when there is no cure.
+ Psychiatrist | Treats illnesses of the mind.
! Sit in on thirty interviews and notice what was not said. | You can ask about suicide calmly and act on the answer.
Listening :: The main instrument.
Serious illness :: Psychosis, depression, addiction.
Medicines for the mind :: Slow to work. Watch the effects.
Risk :: Ask about suicide directly and kindly.
Law and rights :: When may someone be treated against their will?
+ Paediatrician (Pediatrician) | Looks after babies, children and teenagers.
! Play with ten children of different ages and note what each can do. | You can see a very sick baby from the door.
Growth :: Normal changes every month.
Small doses :: By weight, checked twice.
Newborns :: They cannot tell you. Look.
Vaccines and food :: The greatest protection.
Parents :: They are your second patient.
+ Cancer specialist (Oncologist) | Treats people with cancer.
! Follow one patient from the first test to the end of treatment. | You can give hard news and stay in the room.
How cancer grows :: And why each is different.
Treatments :: Surgery, rays, medicines and the immune system.
Team decisions :: No one decides alone.
Hard news :: Sit, speak plainly, stay.
Comfort :: Pain can nearly always be helped.
+ Emergency doctor (Emergency Medicine Doctor) | Treats whoever comes in, whatever it is.
! Train resuscitation with a team each month. | You can lead with a quiet voice.
Who is first :: Not who came first.
Airway, breathing, blood :: In that order, every time.
Wounds and breaks :: Clean, close, set.
Leading in noise :: Short words, clear names.
Nights :: Plan your sleep and your exit.
+ Anaesthetist (Anesthesiologist) | Keeps people asleep, safe and free of pain.
! Practise airways on models until your hands are sure, then with a teacher. | You always have a second and a third plan.
Airways :: Your most important skill.
Drugs by the second :: Know what each does, and how fast.
Watching :: Hours of calm, seconds of danger.
Pain relief :: During, after and at birth.
Intensive care :: Often the same doctors.
+ Radiologist | Reads pictures of the inside of the body.
! Look at five hundred normal chest pictures before the strange ones. | Your report answers the doctor's question in one line.
Normal first :: See thousands before you trust your eye.
X-ray, CT, MRI, ultrasound :: What each shows best.
Clear reports :: Answer the question that was asked.
Radiation :: As little as gives the answer.
Working with AI :: It helps you look. You decide.
+ Pathologist (Infectious Disease Specialist) | Finds the disease in tissue, blood and germs.
! Draw what you see under the microscope for fifty slides. | A senior agrees with your answers, and you know when to ask.
Under the microscope :: Name it exactly. Treatment depends on it.
Germs :: Which, and what still kills them.
Genes :: More answers are written there each year.
Outbreaks :: Your lab may see it first.
After death :: The last question a doctor can answer.
+ Skin doctor (Dermatologist) | Treats skin, hair and nails.
! Keep a photo book of common skin problems on every skin colour. | You know which spot cannot wait.
Patterns :: Learn them on every skin colour.
Skin cancer :: Early means cured.
Small surgery :: Neat and safe.
Infections :: Very common, easily treated.
Confidence :: Skin problems hurt more than skin.

@ surgery | Surgery | doctor:0,1,2,3 | health | 6 | m
path: Medical school and internship, then five or more years of surgical training.
start: Practise knots and drawing. Ask to watch one operation as a student.
+ General surgeon | Operates on the abdomen and many emergencies.
! Tie knots and sew on models every day for three months. | You know when not to operate.
Anatomy in depth :: No surprises.
Knots and stitches :: Thousands, until your hands know.
When not to operate :: The hardest skill.
Keyhole surgery :: Small cuts, a camera and practice.
After the operation :: Most problems come later. Go and look.
+ Brain surgeon (Neurosurgeon) | Operates on the brain, spine and nerves.
! Learn the anatomy so well that you can draw it from any side. | You can stay exact for many hours, and you plan your rest.
Millimetres :: There is no small mistake.
Head injuries :: Pressure must come down quickly.
Working through a microscope :: For hours, without shaking.
Spine :: The larger part of the work.
Talking about risk :: Honest numbers, chosen words.
+ Bone surgeon (Orthopedic Surgeon) | Repairs bones, joints and muscles.
! Put ten broken model bones together with plates and screws. | You can explain to a patient how long healing takes, and why.
Breaks :: Straight, still, then moving again.
Plates, nails, screws :: Carpentry with a pulse.
New joints :: Hips and knees that give life back.
Children's bones :: They still grow.
Physiotherapy :: Half of your result.
+ Heart and vessel surgeon (Cardiothoracic Surgeon; Vascular Surgeon) | Operates on the heart, lungs and blood vessels.
! Practise joining tiny tubes under magnification. | Your stitches do not leak, and your hands stay slow under pressure.
Heart-lung machine :: It lives while you work.
Bypass and valves :: The classic operations.
Vessels :: Save a leg, stop a burst.
Teams :: Ten people moving as one.
Long training :: Among the longest. Be sure.
+ Plastic surgeon | Rebuilds skin, faces and hands.
! Study how wounds heal, and plan three repairs on paper. | You can tell someone that surgery will not make them happy.
Skin and flaps :: Move tissue and keep it alive.
Burns :: Months of care.
Cleft lips and hands :: An hour that changes a life.
Tiny vessels :: Sewing under a microscope.
Saying no :: Not every wish should be cut.
+ Urologist | Treats kidneys, bladder and men's health.
! Learn to use the scope on a trainer until the picture stays steady. | People can talk to you about private things without shame.
Stones :: Break them, or take them out.
Prostate :: Common, slow, sometimes serious.
Cameras and lasers :: Few large cuts today.
Kidneys :: Protect what is left.
Private talks :: Make it easy to say.
+ Eye surgeon (Ophthalmic Surgeon) | Saves and restores sight.
! Practise under a microscope with both hands and both feet. | You can move less than a millimetre on purpose.
The eye exam :: A whole world in a small lamp.
Cataracts :: Twenty minutes, and sight returns.
Pressure in the eye :: It steals sight silently.
Diabetes :: Check eyes before they fail.
Eye camps :: Hundreds of people in a week.
+ Children's surgeon (Pediatric Surgeon) | Operates on babies and children.
! Follow three families from the first meeting to going home. | You explain it to the child first, then to the parents.
Born with it :: Repair in the first days of life.
Tiny bodies :: Heat, fluid and gentle hands.
Common emergencies :: Appendix, hernia, swallowed things.
Speaking with families :: Fear needs clear words.
Growing up :: Your result must last eighty years.

@ nursing | Nursing | nurse:0,1,2 | health | 4
path: Nursing at a university or health college, then your country's licence exam.
start: Learn first aid, and ask to follow a nurse for a day.
+ Nurse [nurse] (Registered Nurse; Clinical Nurse) | Cares for patients hour by hour.
+ Nurse practitioner | A senior nurse who also examines, decides and prescribes.
! Examine and write up fifty patients with a senior checking. | You know which ones you may treat alone and which you must send on.
Examining :: Head to toe, with method.
Deciding :: What is likely, and what is dangerous?
Prescribing :: The law differs by country.
Long illnesses :: Many patients will be yours for years.
Master's degree :: Usual for this role.
+ Midwife | Cares for women and babies before, during and after birth.
! Follow ten women from early visits to after the birth, with your teacher. | You see trouble early and you call early.
Pregnancy visits :: Find the danger early.
Birth :: Patience, and hands that know.
Bleeding :: The first minutes save her.
First breath :: Dry, warm, stimulate, help.
After :: Milk, mood and planning the next.
+ Intensive care nurse (ICU Nurse) | Cares for the most seriously ill.
! Learn every line, pump and alarm around one bed. | You notice the change before the machine does.
Machines :: Know each alarm by its sound.
Breathing support :: Tubes, settings, comfort.
Tiny changes :: Notice before the doctor does.
Many drips :: Labelled, checked, never mixed up.
Families :: Beside the bed at the worst time.
+ Emergency nurse | First to meet each patient who comes in.
! Sort twenty practice patients by danger in ten minutes. | A senior agrees with your order.
Sorting :: Red, yellow, green, in a minute.
Fast hands :: Lines, blood, oxygen.
Injuries :: Stop the bleeding first.
Angry and afraid :: Calm is a skill.
Ready for the next :: Restock before you sit.
+ Children's nurse (Pediatric Nurse) | Cares for ill children and their parents.
! Learn ten ways to make a child less afraid. | You check each dose by weight, twice, every time.
Play :: It gets the medicine in.
Doses by weight :: Two nurses check.
Signs :: A quiet child worries you more than a loud one.
Parents :: Teach them to help.
Pain :: Children show it differently.
+ Cancer nurse (Oncology Nurse) | Helps people through cancer treatment.
! Learn the safe handling of strong medicines with a certified nurse. | Families know what is normal at home, and when to call.
Strong medicines :: Protect the patient and yourself.
Side effects :: Prevent, spot, relieve.
Infection :: A small fever is an emergency.
Being there :: Some days that is the treatment.
Your own heart :: Share the load with your team.
+ Mental health nurse (Psychiatric Nurse) | Supports people whose minds are unwell.
! Practise calming an angry person, with a trainer. | You kept everyone safe and nobody lost their dignity.
Talking :: And knowing when to be silent.
Calming :: Space, voice, time.
Medicines :: Explain, watch, listen.
Safety plans :: Written together.
Hope :: Many people recover. Say so.
+ Community nurse (Community Health Nurse) | Brings care to homes, schools and villages.
! Plan one day of ten home visits. | You saw what the hospital could not see.
Home visits :: Look at the whole house.
Vaccines :: Cold, counted, on time.
Teaching :: Wash, eat, rest, come early.
Working alone :: Know your limits, carry a phone.
Trust :: It opens doors that a badge does not.

@ allied | Other health professions | own | health | 4
path: A degree or diploma in the field, supervised practice, and a licence in most countries.
start: Spend a day with someone who does this work, and ask what patients thank them for.
# Science of the body | Enough to help safely.
! Draw the bones and main muscles of one arm and one leg from memory. | You can explain how a movement happens.
Biology and chemistry :: Your base for everything else.
Anatomy :: Bones, muscles, nerves and organs.
How illness works :: What changes, and why it hurts.
Reading research :: What is proven, and what is fashion?
# With patients | They come first.
! Practise the first five minutes of a meeting with ten people. | They told you their goal in their own words.
Listening :: The first two minutes tell you a lot.
Clean and safe :: Hands, tools, identity.
Explaining :: Simple words, then ask them to repeat.
Consent and privacy :: Always, for everyone.
# Practise | Under supervision.
! Keep a list of every case you helped with and what you would change. | A senior lets you begin alone, and watches.
Placements :: Several places, several teachers.
Notes :: Clear enough for the next person.
Working in a team :: Know what the others do.
Mistakes :: Say so at once. It protects people.
# Get your licence | Then keep learning.
! Write the exams, hours and papers you need on one page. | Every line has a date beside it.
Licence exam :: Look at the rules of the country where you will work.
First job :: A busy hospital teaches fastest.
Courses each year :: Most countries require them.
Working abroad :: Language test, papers checked, sometimes a new exam.
+ Pharmacist [pharmacist] | Makes sure each medicine is right and safe.
+ Physiotherapist | Helps people move again after injury or illness.
! Help one person do their exercises for six weeks. | They can do something again that they had given up.
How we move :: Joints, muscles and balance.
Testing :: What hurts, what is weak, what is stiff?
Exercise plans :: Few, clear and done at home.
Hands-on care :: Useful, but movement does the healing.
After a stroke :: Small steps, many times.
+ Occupational therapist | Helps people do the daily things that matter to them.
! Watch how someone cooks or dresses, and change one thing in the room. | They do it alone now.
Daily life :: Dressing, cooking, working, playing.
Changing the home :: A rail, a ramp, a new handle.
Hands :: Splints and patient practice.
Children :: Play, school and the senses.
Their goals :: Not yours.
+ Radiographer (Medical Technologist) | Takes the pictures doctors need to see inside.
! Learn the right position for ten common pictures, and the dose of each. | Your picture is right the first time.
Positioning :: A good picture on the first try.
Radiation safety :: For them and for you.
Machines :: X-ray, CT, MRI and what each needs.
Frightened patients :: A calm voice makes a still body.
Emergencies :: Fast, exact, at any hour.
+ Laboratory scientist [laboratory-technologist] (Medical Laboratory Scientist) | Runs the tests doctors depend on.
+ Dietitian (Nutritionist) | Helps people eat for their health.
! Plan a week of food for one family with their money and their kitchen. | They still eat that way a month later.
Food science :: What is in it, and what the body does with it.
Illness and food :: Diabetes, kidneys, allergies.
Real meals :: With their money, culture and kitchen.
Changing habits :: One small thing at a time.
False advice :: The internet is full of it. Bring proof.
+ Dentist | Looks after teeth, gums and mouths.
! Train your hands every day with small drills and mirrors on models. | A frightened person came back to you.
Fine handwork :: Tiny, wet, upside down.
Pain :: Numb first, then work.
Fillings and roots :: Save the tooth if you can.
Gums :: The quiet disease.
Running a clinic :: Many dentists own their own.
+ Optometrist | Tests eyes and gives people clear sight.
! Test the sight of twenty people with a supervisor. | You notice the eye disease, not only the glasses.
Testing sight :: "Better one, or two?"
Glasses and lenses :: The right one, well fitted.
Finding disease :: Eyes show diabetes and pressure.
Children :: A child who cannot see the board looks lazy.
When to refer :: Quickly, to the right doctor.
+ Speech therapist | Helps people speak, understand and swallow.
! Record one child's speech, with permission, and plan three games. | The family plays them without you.
How speech works :: Breath, tongue, brain.
Children :: Late talkers, stammering, sounds.
After a stroke :: Finding words again.
Swallowing :: Unseen, and serious.
Other ways to talk :: Signs, pictures and devices.
+ Audiologist | Tests hearing and helps people hear.
! Learn a full hearing test and do it on ten people. | You can explain the chart to a worried parent.
Hearing tests :: For babies and for grandparents.
Hearing aids :: Fitted, tuned, worn.
Balance :: It lives in the ear too.
Noise :: Protect what cannot be repaired.
Patience :: Speak clearly, face to face.
+ Public health specialist [public-health-officer] | Stops illness before it reaches the hospital.
`;
