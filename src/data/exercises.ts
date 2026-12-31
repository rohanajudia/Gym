import type { Exercise, Gear, Joint, Muscle } from '../types';

// id | name | muscle | C compound or I isolation | kind | gear | joints it can irritate | cues | common mistake
// joints: s shoulder, e elbow or wrist, b lower back, k knee, h hip
const RAW = `bench|Barbell bench press|Chest|C|Free weight|bar|s|Pin your shoulder blades back and down, feet flat. Lower to mid-chest with elbows about 45–70° from your ribs. Press up and slightly back.|Bouncing the bar off your chest. Use a spotter or safety pins.
dbbench|Neutral-grip dumbbell bench press|Chest|C|Free weight|db||Palms face each other. Lower until your upper arms are level with the bench. Press without clashing the bells.|Letting the elbows drop far below the bench.
mpress|Machine chest press|Chest|C|Machine|mac||Set the handles level with mid-chest. Keep your back on the pad. Press smoothly and return over 2 seconds.|Seat too low, so your shoulders shrug.
incdb|Incline dumbbell press|Chest|C|Free weight|db|s|Set the bench to 20–30°. Lower to the outside of your upper chest. Press up over your shoulders.|Bench too steep, which turns it into a shoulder press.
incsmith|Incline Smith machine press|Chest|C|Machine|mac|s|Bench at 20–30°, bar path to the upper chest. Pause lightly, then press.|Flaring the elbows straight out to the sides.
floor|Dumbbell floor press|Chest|C|Free weight|db||Lie on the floor with knees bent. Lower until your upper arms touch softly. Pause, then press.|Dropping the elbows onto the floor.
pushup|Push-up|Chest|C|Bodyweight|bw|e|Hands just wider than your shoulders. Squeeze your glutes so your body stays in one line. Chest goes to a fist above the floor.|Hips sagging or half reps.
incpush|Incline push-up|Chest|C|Bodyweight|bw||Hands on a bench or a fixed bar with straight wrists. Keep one line from head to heel. Lower the surface as you get stronger.|Leading with your chin instead of your chest.
cfly|Cable fly|Chest|I|Cable machine|cab|s|Soft bend in the elbows. Open until you feel a chest stretch. Hug the hands together in front of you.|Turning it into a press by bending the elbows.
pecdeck|Pec deck|Chest|I|Machine|mac|s|Seat set so your elbows are at chest height. Open only as far as is comfortable. Squeeze for 1 second.|Letting the stack yank your arms back.
squeeze|Dumbbell squeeze press|Chest|I|Free weight|db||Press two dumbbells together over your chest. Keep squeezing them inward through the whole rep.|Losing the inward squeeze.
latdb|Dumbbell lateral raise|Side delts|I|Free weight|db||Arms slightly in front of your body. Raise to shoulder height, leading with the elbows. Lower over 2 seconds.|Swinging or shrugging the weight up.
latcab|Cable lateral raise|Side delts|I|Cable machine|cab||Stand side-on with the cable at hand height. Sweep out to shoulder height. Control the return.|Leaning away and using momentum.
latmac|Lateral raise machine|Side delts|I|Machine|mac||Line your shoulder joints up with the pivots. Push out through the elbows.|Shrugging at the top.
pushdown|Rope triceps pushdown|Triceps|I|Cable machine|cab||Pin your elbows to your sides. Straighten fully and part the rope. Return until forearms pass level.|Elbows drifting forward.
skull|Dumbbell skull crusher|Triceps|I|Free weight|db|e|Upper arms tilted slightly back. Bend only at the elbows, lowering beside your ears.|Letting the elbows flare wide.
kick|Dumbbell kickback|Triceps|I|Free weight|db||Support one hand on a bench. Hold your upper arm level with your torso. Straighten the elbow and pause.|Swinging the upper arm.
ohcab|Overhead cable triceps extension|Triceps|I|Cable machine|cab|se|Face away from the cable, ribs down. Stretch behind your head, then straighten fully.|Arching the lower back.
ohdb|Overhead dumbbell extension|Triceps|I|Free weight|db|se|Hold one dumbbell in both hands. Lower behind your head, elbows pointing up. Extend smoothly.|Using a weight you can't lower slowly.
ccrunch|Cable crunch|Abs|I|Cable machine|cab|b|Kneel with your hips still. Curl your ribs toward your pelvis. Exhale at the bottom.|Bending at the hips instead of the spine.
macrunch|Ab crunch machine|Abs|I|Machine|mac|b|Curl your ribs toward your hips. Pause, then return slowly.|Pulling with the arms.
rcrunch|Reverse crunch|Abs|I|Bodyweight|bw||Lie down with knees bent. Curl your hips off the floor. Lower slowly without arching.|Swinging the legs for momentum.
pullup|Pull-up|Back|C|Bodyweight|pub|s|Start from a full hang, then pull your shoulder blades down. Drive your elbows to your ribs until your chin clears the bar.|Kipping or cutting the bottom short.
pulldown|Lat pulldown|Back|C|Cable machine|cab||Thighs locked under the pad, chest tall. Pull to your upper chest. Let your arms straighten fully.|Leaning far back or pulling behind the neck.
asspull|Assisted pull-up machine|Back|C|Machine|mac|s|Choose help that lets you hit the reps. Pull your elbows down to your ribs. Log the assistance as a note, not as load.|Stopping short of a full stretch.
onearm|One-arm dumbbell row|Back|C|Free weight|db||One hand and knee on a bench, back flat. Row the dumbbell toward your hip. Stretch at the bottom.|Twisting your torso to lift.
cabrow|Seated cable row|Back|C|Cable machine|cab||Sit tall with a soft knee bend. Pull to your navel and squeeze your shoulder blades. Reach forward under control.|Rocking back and forth.
macrow|Chest-supported machine row|Back|C|Machine|mac||Chest stays on the pad. Pull the elbows back past your ribs. Pause for 1 second.|Lifting your chest off the pad.
csrow|Chest-supported dumbbell row|Back|C|Free weight|db||Lie face down on a 30–45° bench. Row to your lower ribs. Lower to a full stretch.|Shrugging toward your ears.
npulldown|Neutral-grip lat pulldown|Back|C|Cable machine|cab||Palms face each other. Drive the elbows down in front of you. Stretch fully at the top.|Turning it into a row by leaning back.
sapd|Straight-arm pulldown|Back|I|Cable machine|cab||Hinge slightly with arms nearly straight. Sweep the bar to your thighs. Feel the lats stretch on the way up.|Bending the elbows.
pullover|Dumbbell pullover|Back|I|Free weight|db|s|Lie along a bench with ribs down. Lower behind your head to a comfortable stretch. Pull back over your chest.|Arching to get more range.
macpull|Pullover machine|Back|I|Machine|mac|s|Line your shoulders up with the pivot. Push down through the elbows.|Rushing the stretch.
revpec|Reverse pec deck|Rear delts|I|Machine|mac||Chest on the pad, handles at shoulder height. Sweep wide and out. Pause.|Squeezing with the upper traps.
facepull|Cable face pull|Rear delts|I|Cable machine|cab||Rope at upper-chest to face height. Pull toward your forehead with elbows high. Finish with thumbs behind you.|Too much weight, so you lean back.
rearraise|Chest-supported rear delt raise|Rear delts|I|Free weight|db||Face down on an incline bench. Raise out wide with soft elbows. Lower slowly.|Rowing the weight instead of sweeping it out.
ezcurl|EZ-bar curl|Biceps|I|Free weight|bar|e|Elbows by your sides. Curl without moving the upper arms. Lower over 2–3 seconds.|Swinging the hips.
dbcurl|Dumbbell curl|Biceps|I|Free weight|db||Start with palms in and turn them up as you curl. Lower all the way.|Half reps at the bottom.
cabcurl|Cable curl|Biceps|I|Cable machine|cab||Stand a step back from the stack. Curl with still elbows. Keep tension at the bottom.|Letting the elbows travel forward.
hammer|Hammer curl|Biceps|I|Free weight|db||Palms face each other throughout. Curl to shoulder height. Lower with control.|Swinging the dumbbells.
ropeham|Rope hammer curl|Biceps|I|Cable machine|cab||Grip the rope with thumbs up. Curl and hold for a moment.|Leaning back.
cross|Cross-body hammer curl|Biceps|I|Free weight|db||Curl toward the opposite shoulder, one arm at a time, thumb up.|Rolling the shoulder forward.
incurl|Incline dumbbell curl|Biceps|I|Free weight|db|s|Bench at 50–60°, arms hanging behind your body. Curl without the elbows moving forward.|Going too heavy and losing the stretch.
preacher|Preacher curl machine|Biceps|I|Machine|mac||Armpits snug to the pad. Lower until your arms are almost straight. Curl smoothly.|Dropping into the bottom position.
conc|Concentration curl|Biceps|I|Free weight|db||Elbow against your inner thigh. Curl to your shoulder and squeeze.|Pushing with the leg.
squat|Barbell back squat|Quads|C|Free weight|bar|kbhs|Brace as if about to be punched. Sit down between your hips with knees tracking over toes. Drive up through your whole foot.|Knees caving in, or losing your brace. Set the safety pins.
hack|Hack squat machine|Quads|C|Machine|leg|kb|Back flat on the pad. Lower as deep as you can with heels down. Push through mid-foot.|Hips peeling off the pad.
legpress|Leg press|Quads|C|Machine|leg||Feet shoulder width on the plate. Lower until just before your hips curl up. Press without locking hard.|Going so deep that your lower back rounds.
goblet|Goblet squat to a box|Quads|C|Free weight|db||Hold a dumbbell at your chest. Sit back to a box at a pain-free height. Stand tall.|Collapsing onto the box.
stepup|Low step-up|Quads|C|Free weight|db||Use a step below knee height. Drive through the front heel. Lower slowly.|Pushing off with the back foot.
legext|Leg extension|Quads|I|Machine|mac|k|Line your knee up with the pivot. Straighten fully and pause. Lower over 2–3 seconds.|Kicking the weight up.
cyclist|Heel-raised goblet squat|Quads|C|Free weight|db|k|Heels on small plates, dumbbell at your chest. Stay upright and let the knees travel forward.|Rushing the lowering phase.
wallsit|Wall sit|Quads|I|Bodyweight|bw||Back flat on the wall. Slide to a pain-free depth and hold. Breathe steadily.|Resting your hands on your thighs.
securl|Seated leg curl|Hamstrings|I|Machine|mac||Thigh pad snug, knee in line with the pivot. Curl fully. Return over 3 seconds.|Lifting your hips off the seat.
lycurl|Lying leg curl|Hamstrings|I|Machine|mac||Hips pressed into the pad. Curl toward your glutes. Lower slowly.|Arching the lower back.
slider|Sliding leg curl|Hamstrings|I|Bodyweight|bw||Lie on your back with heels on sliders or a towel. Lift your hips, slide out slowly, then pull back.|Letting the hips drop.
ballcurl|Swiss ball leg curl|Hamstrings|I|Bodyweight|bw||Heels on the ball, hips high. Pull the ball in, then roll out slowly.|Hips sinking as you curl.
rdl|Barbell Romanian deadlift|Hamstrings|C|Free weight|bar|b|Soft knees, bar against your thighs. Push your hips back until your hamstrings stretch. Stand by driving the hips forward.|Rounding the back to reach lower.
dbrdl|Dumbbell Romanian deadlift|Hamstrings|C|Free weight|db|b|Dumbbells slide down your thighs. Hips go back, spine stays long. Stop at the stretch.|Turning it into a squat.
cabpull|Cable pull-through|Hamstrings|C|Cable machine|cab||Face away with the rope between your legs. Push your hips back, then squeeze your glutes to stand.|Pulling with the arms.
longbridge|Long-lever glute bridge|Hamstrings|C|Bodyweight|bw||On your back with heels further from your hips than usual. Lift and hold for 2 seconds.|Arching instead of squeezing the glutes.
thrust|Barbell hip thrust|Glutes|C|Free weight|bar||Upper back on a bench, bar padded across your hips. Chin tucked, shins vertical at the top. Squeeze for 1 second.|Overarching the lower back at the top.
macthrust|Hip thrust machine|Glutes|C|Machine|mac||Belt or pad snug across your hips. Drive up until your torso is level. Control the way down.|Pushing through your toes.
slbridge|Single-leg glute bridge|Glutes|C|Bodyweight|bw||One foot planted, other knee held in. Lift until your hips are level.|Letting one hip drop.
lunge|Walking dumbbell lunge|Glutes|C|Free weight|db|kh|Take a long step and lower the back knee toward the floor. Push through the front heel. Reps are per leg.|Steps too short, so the knee takes the load.
bss|Bulgarian split squat|Glutes|C|Free weight|db|kh|Back foot on a bench. Lean slightly forward and lower straight down. Reps are per leg.|Balancing on the back foot.
stcalf|Standing calf raise|Calves|I|Machine|mac||Drop the heels for a full stretch and pause. Rise onto your big toe and squeeze.|Bouncing at the bottom.
lpcalf|Leg press calf raise|Calves|I|Machine|leg||Balls of your feet on the lower edge, knees soft. Stretch, then press.|Unlocking the safeties without need.
slcalf|Single-leg calf raise|Calves|I|Bodyweight|bw||Ball of one foot on a step, hold something for balance. Full stretch, full rise. Reps are per leg.|Rushing the reps.
secalf|Seated calf raise|Calves|I|Machine|mac||Pad just above the knees. Pause in the stretch, then rise high.|Short, bouncing reps.
dbseat|Seated dumbbell calf raise|Calves|I|Free weight|db||Dumbbells on your knees, toes on a plate. Slow stretch, high squeeze.|Lifting the weight with your arms.
dbohp|Seated dumbbell shoulder press|Front delts|C|Free weight|db|s|Bench one notch back from upright. Start at ear height, elbows slightly forward. Press overhead with ribs down.|Arching into an incline press.
macohp|Machine shoulder press|Front delts|C|Machine|mac|s|Handles start at about ear height. Press without shrugging. Lower over 2 seconds.|Seat too low, forcing the shoulders back.
landmine|Half-kneeling landmine press|Front delts|C|Free weight|bar||Kneel on the side you press with. Press up and forward, reaching at the top.|Leaning sideways.
kneelpress|Half-kneeling cable press|Front delts|C|Cable machine|cab||Cable low behind you, press up and forward. Squeeze the glute of the kneeling leg.|Twisting toward the stack.
hkr|Hanging knee raise|Abs|C|Bodyweight|pub|s|Hang still. Curl your pelvis up as the knees rise. Lower slowly.|Swinging.
capt|Captain's chair knee raise|Abs|C|Bodyweight|mac||Forearms on the pads, shoulders down. Curl your hips up toward your ribs.|Only lifting the thighs.
pallof|Pallof press|Core|I|Cable machine|cab||Stand side-on to a chest-height cable. Press straight out and don't let it turn you. Reps are per side.|Standing too close to feel any pull.
deadbug|Dead bug|Core|I|Bodyweight|bw||Lower back pressed to the floor. Extend the opposite arm and leg slowly. Reps are per side.|Letting the back arch.
sideplank|Side plank|Core|I|Bodyweight|bw|s|Elbow under your shoulder, hips high, body in one line. Hold each side.|Letting the hips sag.
incbar|Incline barbell bench press|Chest|C|Free weight|bar|s|Bench at 15–30°. Lower the bar to your upper chest with your forearms vertical. Press up and slightly back until it is over your shoulders.|Bench too steep, so your shoulders do the work.
lowfly|Low-to-high cable fly|Chest|I|Cable machine|cab|s|Pulleys at the bottom, one step forward, elbows soft. Sweep your hands up and together to chin height. Return slowly.|Bending the elbows and pressing the weight.
decpush|Feet-raised push-up|Chest|C|Bodyweight|bw|se|Feet on a bench, hands just wider than your shoulders. Keep one line from head to heel. Lower your upper chest to a fist above the floor.|Hips sagging as you tire.
dip|Chest dip|Chest|C|Bodyweight|mac|s|Support yourself on the bars and lean forward a little. Lower until your upper arms are level with the floor. Press back up smoothly.|Dropping deep into your shoulders at the bottom.
ohp|Standing barbell shoulder press|Front delts|C|Free weight|bar|sb|Bar on your upper chest, hands just outside your shoulders. Squeeze your glutes and press straight up. Move your head back, then through.|Leaning back and turning it into an incline press.
frontraise|Dumbbell front raise|Front delts|I|Free weight|db|s|Dumbbells in front of your thighs, elbows soft. Raise to shoulder height without swinging. Lower over 2 seconds.|Leaning back to throw the weight up.
uprow|Wide-grip cable upright row|Side delts|C|Cable machine|cab|s|Hands wider than your shoulders. Pull your elbows out and up to shoulder height, no higher. Lower slowly.|Using a narrow grip or pulling to your chin.
cabext|Cable external rotation|Rotator cuff|I|Cable machine|cab||Cable at elbow height, a rolled towel between elbow and ribs. Keep the elbow bent at 90° and turn your forearm outward. Reps are per side.|Letting the elbow drift away from your side.
sideext|Side-lying external rotation|Rotator cuff|I|Free weight|db||Lie on your side with the top elbow bent at 90° against your ribs. Turn the forearm up past level. Lower over 3 seconds. Reps are per side.|Using a weight that makes you roll back.
kneeext|Elbow-on-knee external rotation|Rotator cuff|I|Free weight|db|s|Sit with one foot on the bench and that elbow on your knee, bent at 90°. Lower the forearm forward, then turn it back up. Reps are per side.|Lifting the elbow off your knee.
dbshrug|Dumbbell shrug|Traps|I|Free weight|db||Dumbbells at your sides, arms straight. Lift your shoulders straight up toward your ears. Hold for 1 second and lower fully.|Rolling your shoulders in circles.
barshrug|Barbell shrug|Traps|I|Free weight|bar||Hold the bar at your thighs, hands outside your legs. Lift your shoulders straight up, pause, and lower fully.|Bending the elbows or bouncing with the knees.
farmer|Farmer's walk|Forearms|C|Free weight|db||Pick up a heavy pair with a flat back. Walk tall with short, steady steps and level shoulders. Put them down before your grip fails.|Letting the weights swing or your shoulders round.
barrow|Barbell bent-over row|Back|C|Free weight|bar|b|Hinge until your torso is 30–45° above level, knees soft. Row the bar to your lower ribs. Lower until your arms are straight.|Standing up a little more with every rep.
yraise|Incline Y raise|Back|I|Free weight|db|s|Face down on an incline bench with light dumbbells, thumbs up. Raise your arms in a Y in line with your body. Pause, then lower slowly.|Going too heavy and shrugging the weight up.
invrow|Inverted row|Back|C|Bodyweight|bar||Lie under a bar set at hip height, heels on the floor. Pull your chest to the bar with your body in one line. Lower with control.|Letting your hips sag.
chinup|Chin-up|Back|C|Bodyweight|pub|e|Palms face you, hands at shoulder width. From a full hang, pull your elbows down until your chin clears the bar.|Swinging, or stopping short of straight arms.
backext|45° back extension|Lower back|I|Bodyweight|mac|b|Set the pad just below your hip bones. Lower with a long spine until your hamstrings stretch. Rise until your body is straight, no further.|Swinging up and arching past straight.
goodmorning|Barbell good morning|Lower back|C|Free weight|bar|b|Light bar on your upper back, knees soft. Push your hips back until your torso is nearly level. Drive the hips forward to stand.|Rounding your back to get lower.
birddog|Bird dog|Lower back|I|Bodyweight|bw||On hands and knees, reach one arm and the opposite leg out level. Hold 2 seconds without tilting your hips. Reps are per side.|Lifting the leg so high that your back arches.
superman|Lying back raise|Lower back|I|Bodyweight|bw|b|Lie face down with your arms out in front. Lift your chest and legs a little off the floor. Hold 2 seconds and lower.|Throwing your head back.
deadlift|Barbell deadlift|Hamstrings|C|Free weight|bar|b|Bar over mid-foot, back flat, arms straight. Brace and push the floor away. Stand tall with the bar close to your legs, then lower it the same way.|Rounding your lower back or jerking the bar off the floor.
cgbench|Close-grip bench press|Triceps|C|Free weight|bar|se|Hands at shoulder width, elbows close to your ribs. Lower to your lower chest, then press straight up.|Gripping so narrow that your wrists bend.
diamond|Close-hands push-up|Triceps|C|Bodyweight|bw|e|Hands under your chest, just inside shoulder width. Let your elbows brush your ribs on the way down. Keep your body in one line.|Letting the elbows flare out wide.
wristcurl|Dumbbell wrist curl|Forearms|I|Free weight|db|e|Forearms on your thighs or a bench, palms up, wrists past the edge. Let the weight roll down, then curl your knuckles up.|Lifting the forearms to help.
revwrist|Reverse wrist curl|Forearms|I|Free weight|db|e|Forearms supported, palms down, wrists past the edge. Lift your knuckles, pause, and lower slowly. Go light.|Using a weight that cuts the range short.
revcurl|Reverse EZ-bar curl|Forearms|I|Free weight|bar|e|Overhand grip, elbows at your sides. Curl to chest height with straight wrists. Lower over 3 seconds.|Letting your wrists fold.
deadhang|Dead hang|Forearms|I|Bodyweight|pub|s|Hang from a bar with a full grip, shoulders lightly pulled down. Breathe and hold. Step down before your grip gives way.|Dropping off the bar when you tire.
crunch|Crunch|Abs|I|Bodyweight|bw||On your back, knees bent. Curl your ribs toward your hips until your shoulder blades lift. Lower slowly.|Pulling on your neck with your hands.
legraise|Lying leg raise|Abs|I|Bodyweight|bw|b|Press your lower back into the floor. Raise straight legs to vertical, then lower only as far as your back stays flat.|Letting your lower back arch off the floor.
plank|Plank|Core|I|Bodyweight|bw||Elbows under your shoulders. Squeeze your glutes, pull your ribs down and keep one line from head to heel. Keep breathing.|Hips sagging or pushed up high.
bicycle|Bicycle crunch|Abs|I|Bodyweight|bw||Lift your shoulder blades. Bring one knee in as the opposite shoulder turns toward it, then swap slowly. Reps are per side.|Pedalling fast without turning your chest.
woodchop|Cable woodchop|Core|I|Cable machine|cab|b|Pulley high, feet wide. Pull across your body to the opposite hip, turning your chest and hips together. Reps are per side.|Pulling with the arms instead of turning.
russian|Russian twist|Core|I|Bodyweight|bw|b|Sit back slightly with a long spine, heels on the floor. Turn your chest from side to side. Both sides make one rep.|Moving only the arms with a rounded back.
sidebend|Dumbbell side bend|Core|I|Free weight|db|b|Hold one dumbbell. Bend toward it, then pull yourself upright with the opposite side of your waist. Reps are per side.|Holding a dumbbell in each hand, which cancels out the work.
scappush|Scapular push-up|Serratus|I|Bodyweight|bw||In a push-up position with straight arms, let your chest sink between your shoulder blades. Then push the floor away to spread them.|Bending your elbows.
cabpunch|Standing cable punch|Serratus|I|Cable machine|cab||Cable at chest height behind you. Press forward, then reach a little further so your shoulder blade slides around your ribs. Reps are per side.|Stopping before the extra reach.
floorpunch|Lying dumbbell reach|Serratus|I|Free weight|db||On your back, dumbbells straight up over your shoulders. Keep your elbows locked and reach for the ceiling. Lower the shoulders slowly.|Bending your elbows to help.
bridge|Glute bridge|Glutes|C|Bodyweight|bw||On your back, feet flat near your hips. Squeeze your glutes and lift until your body is straight from shoulder to knee. Pause.|Pushing up with your lower back.
cabkick|Cable glute kickback|Glutes|I|Cable machine|cab||Ankle strap on the low pulley, hold the frame. Push the leg back without arching your back. Pause. Reps are per leg.|Swinging the leg for height.
abmachine|Hip abduction machine|Outer hips|I|Machine|mac||Sit tall with the pads outside your knees. Push your knees apart, pause, and return over 2 seconds.|Letting the weights slam back.
cababd|Standing cable hip abduction|Outer hips|I|Cable machine|cab||Strap on the ankle away from the stack, hold on. Lift that leg out to the side with your toes forward. Reps are per leg.|Leaning over to swing the leg.
sidelift|Side-lying leg raise|Outer hips|I|Bodyweight|bw||Lie on your side with your hips stacked. Lift the top leg with the foot level. Lower slowly. Reps are per leg.|Rolling backward, so the front of your hip takes over.
admachine|Hip adduction machine|Inner thighs|I|Machine|mac||Start where you feel a mild stretch. Squeeze your knees together, pause, and open slowly.|Starting too wide with too much weight.
cabadd|Standing cable hip adduction|Inner thighs|I|Cable machine|cab||Strap on the ankle nearest the stack, hold on. Pull that leg across in front of the other. Return slowly. Reps are per leg.|Twisting your hips to get more range.
copen|Copenhagen side plank|Inner thighs|I|Bodyweight|bw|k|Side plank with your top knee on a bench. Lift your hips and squeeze the lower leg up toward the bench. Hold each side.|Putting your foot on the bench before the knee version is easy.
sumosq|Wide-stance dumbbell squat|Inner thighs|C|Free weight|db|h|Feet wide, toes turned out, one dumbbell between your legs. Sit straight down with your knees over your toes, then stand.|Letting your knees fall inward.
cabknee|Cable knee drive|Hip flexors|I|Cable machine|cab|h|Strap on one ankle, back to the low pulley, hold on. Drive the knee up past hip height. Lower slowly. Reps are per leg.|Leaning back to lift the knee.
march|Standing knee raise|Hip flexors|I|Bodyweight|bw||Stand tall and hold on if you need to. Lift one knee above hip height and hold 2 seconds. Reps are per leg.|Rounding your lower back to get higher.
slraise|Straight-leg raise|Hip flexors|I|Bodyweight|bw||On your back, one knee bent. Tighten the thigh of the straight leg and lift it as high as the other knee. Lower slowly. Reps are per leg.|Bending the leg you lift.
bwsquat|Bodyweight squat|Quads|C|Bodyweight|bw||Feet shoulder width, arms forward. Sit down between your hips as deep as you can with your heels flat. Stand tall.|Heels lifting or knees falling inward.
frontsq|Barbell front squat|Quads|C|Free weight|bar|keb|Bar on the front of your shoulders, elbows high. Sit straight down with an upright chest. Drive up through mid-foot.|Dropping your elbows, so the bar pulls you forward.
nordic|Nordic hamstring curl|Hamstrings|I|Bodyweight|bw|k|Kneel on a pad with your heels held down. Stay straight from knee to head and lower as slowly as you can. Push off the floor to return.|Bending at the hips to make it easier.
tibraise|Wall toe raise|Shins|I|Bodyweight|bw||Lean your back on a wall with your heels a foot's length away from it. Keep your legs straight and pull your toes up high. Lower slowly.|Rocking your hips instead of using your shins.
dbtib|Seated dumbbell toe raise|Shins|I|Free weight|db||Sit on a bench with a light dumbbell held between your feet. Pull your toes up toward your shins. Lower slowly.|Letting the weight drop between reps.
heelwalk|Heel walk|Shins|I|Bodyweight|bw||Lift your toes and the balls of your feet. Walk on your heels with small steps, standing tall.|Letting your toes sink as you tire.`;

const HOLDS = ['wallsit', 'sideplank', 'farmer', 'deadhang', 'plank', 'copen', 'heelwalk'];

export const LIBRARY: Record<string, Exercise> = Object.fromEntries(
  RAW.split('\n').map((line) => {
    const [id, name, muscle, type, kind, gear, joints, cue, avoid] = line.split('|');
    const exercise: Exercise = {
      id,
      name,
      muscle: muscle as Muscle,
      compound: type === 'C',
      kind,
      gear: gear as Gear,
      joints: [...joints] as Joint[],
      cue,
      avoid,
      hold: HOLDS.includes(id),
      bodyweight: kind === 'Bodyweight',
    };
    return [id, exercise];
  }),
);
