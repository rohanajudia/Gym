/*
 How each exercise looks at the start and the end of a rep. The figure faces right on a 240 x 200 stage, with the floor at 186.
 id | muscles lit | start | end | equipment

 A pose is "hip x,y,lean arm leg [far arm] [far leg]". Lean is degrees forward of upright, so -90 lies on the back.
 A limb is either "x,y", a place the hand or ankle reaches for, or "a10,90", the directions of its two bones:
 0 is straight down, 90 is forward, 180 is up. A front view starts with F: "F hip-height,torso-length[,lean] arm [leg] [other arm]
 [other leg]", and its angles open outward from the body.
*/
const STAND = '110,182', SIT = '146,182', SEAT = 'pad:102,147,46,0 post:102,152';
const LIE = '165,182', FLAT = 'pad:100,145,104,0 post:66,150 post:134,150';
const INCLINE = 'pad:97,128,72,30 pad:138,146,36,0 post:128,150 post:84,138';
const PRONE = 'pad:104,140,86,-40 post:92,150';
const RAW = `
bench|chest|128,132,-90 80,79 ${LIE}|128,132,-90 87,113 ${LIE}|${FLAT} bar
dbbench|chest|128,132,-90 80,79 ${LIE}|128,132,-90 87,116 ${LIE}|${FLAT} db
mpress|chest|102,138,-3 a35,85 ${SIT}|102,138,-3 a80,88 ${SIT}|${SEAT} pad:90,108,62,90 grip arm:190,96
incdb|chest|132,138,-58 92,58 172,182|132,138,-58 99,94 172,182|${INCLINE} db
incsmith|chest|132,138,-58 92,58 172,182|132,138,-58 99,94 172,182|${INCLINE} rail:96 bar
floor|chest|128,174,-90 80,121 168,182|128,174,-90 88,156 168,182|db
pushup|chest|119,146,69 166,184 40,178|124,167,84 166,184 40,178|
incpush|chest|122,119,46 172,138 60,180|131,132,56 172,138 60,180|box:158,142,50,44
cfly|chest|F 97,50 a82,86|F 97,50 a48,-78|cable:14,40 cable2:226,40 grip
pecdeck|chest|F 132,50 a84,96 a50,2|F 132,50 a56,-88 a50,2|pad:120,108,60,90 pad:120,142,44,0 grip
squeeze|chest|128,132,-90 80,79 ${LIE}|128,132,-90 84,112 ${LIE}|${FLAT} db
latdb|side|F 97,50 a8,8|F 97,50 a84,80|db
latcab|side|F 97,50 a4,4 - a30,-70|F 97,50 a84,82 - a30,-70|cable:14,178 grip
latmac|side|F 132,50 a14,-20 a50,2|F 132,50 a86,-10 a50,2|pad:120,108,60,90 pad:120,142,44,0 cuff
pushdown|tri|100,97,7 a4,112 104,182|100,97,7 a4,8 104,182|cable:158,10 grip
skull|tri|128,132,-90 a188,184 ${LIE}|128,132,-90 a192,278 ${LIE}|${FLAT} db
kick|tri|92,102,80 a-84,0 96,182 168,140|92,102,80 a-84,-86 96,182 168,140|pad:180,146,56,0 post:180,150 db
ohcab|tri|112,99,16 a158,292 132,182 - 84,180|112,99,16 a160,170 132,182 - 84,180|cable:22,30 grip
ohdb|tri|102,138,0 a172,300 ${SIT}|102,138,0 a174,182 ${SIT}|${SEAT} pad:90,112,58,90 db
ccrunch|abs|108,140,6 a120,196 a0,-90|108,140,72 a70,132 a0,-90|cable:176,8 grip
macrunch|abs|102,138,-8 a62,160 ${SIT}|102,138,42 a96,170 ${SIT}|${SEAT} grip arm:196,60
rcrunch|abs|125,174,-90 129,182 a128,50|119,158,-109 129,182 a196,128|
pullup|back|116,106,0 124,2 a-4,-66|116,70,-8 124,2 a8,-60|beam:2
pulldown|back|102,138,2 114,34 ${SIT}|102,138,-14 116,88 ${SIT}|${SEAT} pad:134,122,26,0 cable:118,-8 wide
asspull|back|116,106,0 124,2 a24,-62|116,72,-6 124,2 a24,-62|beam:2 knee
onearm|back|92,104,80 a2,2 98,182 168,140 a28,-88|92,104,80 a-72,-6 98,182 168,140 a28,-88|pad:142,147,110,0 post:104,152 post:182,152 db
cabrow|back|88,146,12 146,120 158,164|88,146,-4 106,126 158,164|pad:84,156,50,0 post:84,160 box:158,148,8,38 cable:222,122 grip
macrow|back|96,138,6 a72,80 ${SIT}|96,138,6 a-34,70 ${SIT}|${SEAT} pad:122,106,46,94 grip arm:196,98
csrow|back|82,142,50 a0,0 16,182|82,142,50 a-62,0 16,182|${PRONE} db
npulldown|back|102,138,2 112,34 ${SIT}|102,138,-14 122,92 ${SIT}|${SEAT} pad:134,122,26,0 cable:118,-8 grip
sapd|back|96,99,20 a122,126 108,182|96,99,20 a6,2 108,182|cable:196,10 grip
pullover|back|128,132,-90 a184,188 ${LIE}|128,132,-90 a252,246 ${LIE}|${FLAT} db
macpull|back|102,138,-4 a158,150 ${SIT}|102,138,-4 a22,74 ${SIT}|${SEAT} pad:90,110,60,90 grip arm:70,40
revpec|rear|F 132,50 a56,-88 a50,2|F 132,50 a86,88 a50,2|pad:120,142,44,0 grip
facepull|rear|96,98,-4 a88,88 100,182|96,98,-8 a96,150 100,182|cable:226,46 grip
rearraise|rear|F 97,16 a4,4|F 97,16 a84,80|db
ezcurl|bi|106,97,0 a2,10 ${STAND}|106,97,0 a10,150 ${STAND}|bar
dbcurl|bi|106,97,0 a2,8 ${STAND}|106,97,0 a10,150 ${STAND}|db
cabcurl|bi|98,97,0 a2,12 102,182|98,97,0 a10,146 102,182|cable:170,178 grip
hammer|bi|106,97,0 a0,8 ${STAND}|106,97,0 a8,146 ${STAND}|db
ropeham|bi|98,97,0 a2,12 102,182|98,97,0 a10,146 102,182|cable:170,178 grip
cross|bi|F 97,50 a6,6 - a6,6|F 97,50 a8,-152 - a6,6|db
incurl|bi|116,138,-34 a-4,4 158,182|116,138,-34 a4,146 158,182|pad:93,117,66,56 pad:124,147,40,0 post:112,152 db
preacher|bi|92,138,14 a52,60 136,182|92,138,14 a52,164 136,182|pad:86,147,40,0 post:86,152 pad:130,116,40,40 post:134,130 grip
conc|bi|90,138,44 a14,6 134,182 138,128|90,138,44 a14,152 134,182 138,128|pad:86,147,44,0 post:86,152 db
squat|quad|106,97,4 a-28,168 ${STAND}|84,142,40 a-46,150 ${STAND}|barback
hack|quad|96,96,-26 a14,150 134,168|111,126,-26 a14,150 134,168|sled:134,172 back
legpress|quad|92,150,-52 a30,60 152,92|92,150,-52 a30,60 130,116|pad:76,142,66,38 pad:98,160,36,0 post:86,164 plate
goblet|quad|110,97,4 a14,146 114,182|86,138,30 a22,150 114,182|box:58,148,42,38 db
stepup|quad|108,104,16 a4,4 140,160 - 98,182|136,76,4 a0,0 140,160 - a2,-34|box:122,164,56,22 db
legext|quad|92,138,-8 a-12,10 a86,4|92,138,-8 a-12,10 a86,84|${SEAT} pad:82,112,60,98 shin
cyclist|quad|108,92,4 a14,146 112,176|92,134,14 a18,148 112,176|wedge:100,186 db
wallsit|quad|86,140,0 a4,12 128,182|86,140,0 a4,12 128,182|wall:72
securl|ham|92,138,-8 a-12,10 a86,76|92,138,-8 a-12,10 a86,-22|${SEAT} pad:82,112,60,98 shin
lycurl|ham|124,136,90 a24,84 a-90,-94|124,136,90 a24,84 a-90,-178|pad:134,149,122,0 post:88,154 post:180,154 shin
slider|ham|119,166,-101 124,181 200,180|113,154,-115 122,181 150,180|
ballcurl|ham|118,158,-109 125,180 196,150|111,146,-124 123,180 152,150|ball
rdl|ham|104,97,4 a2,2 ${STAND}|84,106,74 a-16,-14 ${STAND}|bar
dbrdl|ham|104,97,4 a2,2 ${STAND}|84,106,74 a-16,-14 ${STAND}|db
cabpull|ham|84,107,72 a-44,-44 112,182|108,97,2 a-4,2 112,182|cable:14,168 grip
longbridge|ham|122,174,-90 126,181 192,182|116,157,-110 124,181 192,182|
thrust|glute|110,170,-46 a60,40 152,182|124,140,-88 a50,80 152,182|pad:64,146,50,0 post:64,150 barhip
macthrust|glute|110,170,-46 a40,20 152,182|124,140,-88 a40,50 152,182|pad:64,146,50,0 post:64,150 belt
slbridge|glute|122,174,-90 126,181 154,182 - a150,40|115,155,-113 123,181 154,182 - a150,40|
lunge|glute|106,102,3 a0,0 148,182 - 62,178|108,137,4 a0,0 148,182 - 62,178|db
bss|glute|108,102,10 a0,0 134,182 - 62,138|104,136,16 a0,0 134,182 - 62,138|pad:52,147,46,0 post:52,152 db
stcalf|calf|110,99,0 a20,130 110,184|110,86,0 a20,130 110,171|step:124,186 toe:124,180 shoulder
lpcalf|calf|92,150,-52 a30,60 152,94|92,150,-52 a30,60 158,87|pad:76,142,66,38 pad:98,160,36,0 post:86,164 plate
slcalf|calf|110,99,0 a50,80 110,184 - a10,-70|110,86,0 a50,80 110,171 - a10,-70|step:124,186 toe:124,180
secalf|calf|92,138,0 a40,70 136,184|92,138,0 a40,66 136,171|${SEAT} step:150,186 toe:150,180 kneepad
dbseat|calf|92,138,0 a40,70 136,184|92,138,0 a40,66 136,171|${SEAT} step:150,186 toe:150,180 kneedb
dbohp|front|102,138,-6 a48,176 ${SIT}|102,138,-6 a170,178 ${SIT}|${SEAT} pad:88,112,60,96 db
macohp|front|102,138,-4 a48,176 ${SIT}|102,138,-4 a168,178 ${SIT}|${SEAT} pad:88,112,60,94 grip arm:44,60
landmine|front|104,140,4 a24,150 144,182 - a0,-90|104,140,12 a128,134 144,182 - a0,-90|pole:226,182
kneelpress|front|108,140,4 a24,150 148,182 - a0,-90|108,140,10 a128,134 148,182 - a0,-90|cable:18,176 grip
hkr|abs|118,106,0 124,2 a8,-46|122,104,-10 124,2 a112,20|beam:2
capt|abs|112,100,0 a4,92 a6,-34|115,99,-8 a-4,92 a112,20|pad:92,72,56,90 pad:134,84,40,0 post:88,100
pallof|abs|106,99,2 a18,112 110,182|106,99,2 a82,88 110,182|grip loop
deadbug|abs|125,174,-90 a180,180 a180,92 a180,180 a180,92|125,174,-90 a262,262 a98,98 a180,180 a180,92|
sideplank|abs|112,163,80 a0,92 28,178|112,161,79 a0,92 28,178|
incbar|chest|132,138,-58 92,58 172,182|132,138,-58 99,94 172,182|${INCLINE} bar
lowfly|chest|F 97,50 a38,30|F 97,50 a30,-135|cable:14,178 cable2:226,178 grip
decpush|chest|116,137.5,81.5 166,184 32,150|117,157.5,95 166,184 32,150|box:14,161,42,25
dip|chest|118,104,12 130,111 a-10,-80|112,126,28 130,111 a-14,-84|bars:130,113
ohp|front|106,97,0 a52,172 ${STAND}|106,97,0 a174,178 ${STAND}|bar
frontraise|front|106,97,0 a6,6 ${STAND}|106,97,0 a88,90 ${STAND}|db
uprow|side|F 97,50 a10,8|F 97,50 a84,-58|cable:120,182 rod
cabext|cuff|F 97,50 a4,-78 - a7,6|F 97,50 a4,74 - a7,6|cable:226,118 grip
sideext|cuff|128,170,-90 a100,62 a80,100 a-92,-90|128,170,-90 a100,168 a80,100 a-92,-90|db
kneeext|cuff|92,138,8 a68,84 136,144 - 128,182|92,138,8 a68,176 136,144 - 128,182|pad:110,151,92,0 post:78,154 post:142,154 db
dbshrug|trap|F 97,50 a8,4|F 97,50 a8,4|db shrug
barshrug|trap|F 97,50 a12,2|F 97,50 a12,2|longbar shrug
farmer|fore|108,97,3 a2,2 130,181 - 84,181|108,97,3 a2,2 86,181 - 128,181|db
barrow|back|86,108,62 a0,0 ${STAND}|86,108,62 a-58,8 ${STAND}|bar
yraise|back|82,142,50 a0,0 16,182|82,142,50 a130,130 16,182|${PRONE} db
invrow|back|144,156,-73.7 112,92 225,180|155,132,-55.7 112,92 225,180|rail:112 wide
chinup|back|116,106,0 124,2 a-4,-66|116,69,-9 124,2 a8,-60|beam:2
backext|low|114,112,140 a-110,30 54,172|114,112,45 a-15,125 54,172|pad:109,135,46,-45 post:113,138 box:34,180,34,7
goodmorning|low|106,97,4 a-28,168 ${STAND}|84,106,72 a-96,100 ${STAND}|barback
birddog|low|96,141,74 a0,0 a0,-90 a0,0 a0,-90|96,141,74 a0,0 a-90,-90 a96,96 a0,-90|
superman|low|112,178,90 a92,90 a-90,-90|112,177,76 a106,104 a-97,-101|
deadlift|glute|71,138,55 112,166 108,182|106,97,2 110,103 108,182|bar
cgbench|tri|128,132,-90 80,79 ${LIE}|128,132,-90 92,114 ${LIE}|${FLAT} bar
diamond|tri|119,146,69 166,184 40,178|124,167,84 163,184 40,178|
wristcurl|fore|92,138,24 a4,84 a86,4|92,138,24 a4,84 a86,4|${SEAT} wrist:38,140
revwrist|fore|92,138,24 a4,84 a86,4|92,138,24 a4,84 a86,4|${SEAT} wrist:52,122
revcurl|fore|106,97,0 a2,10 ${STAND}|106,97,0 a10,142 ${STAND}|bar
deadhang|fore|116,105,0 124,2 a6,-52|116,106,0 124,2 a6,-54|beam:2
crunch|abs|125,174,-90 a120,262 158,182|125,174,-66 a96,238 158,182|
legraise|abs|125,174,-90 a88,92 a96,96|125,174,-90 a88,92 a174,176|
plank|abs|111,163,80 a0,90 27.5,178|111,161.6,79 a0,90 27.5,178|
bicycle|abs|125,174,-64 a158,292 a156,66 - a106,100|125,174,-64 a158,292 a106,100 - a156,66|
woodchop|obl|F 97,50,-9 82,28 a14,2 82,28|F 97,50,9 147,98 a14,2 147,98|cable:16,10 grip
russian|obl|112,176,-36 a78,96 162,181|112,176,-36 a16,52 162,181|
sidebend|obl|F 97,50,-20 a0,0 - a52,-74|F 97,50,4 a5,3 - a52,-74|db
scappush|serr|119.5,148,69 166,184 40,178|118,144,69 166,184 40,178|reach
cabpunch|serr|100,97,6 a-24,96 122,182 - 74,182|100,97,10 a86,88 122,182 - 74,182|cable:16,66 grip reach
floorpunch|serr|125,174,-90 a180,180 158,182|125,174,-90 a180,180 158,182|db reach
bridge|glute|122,174,-90 126,181 154,182|115,155,-113 123,181 154,182|
cabkick|glute|104,98,12 150,84 a6,-14 - 106,182|104,98,24 150,84 a-48,-50 - 106,182|rail:152 fcable:214,176
abmachine|abd|F 132,50 a16,-20 a16,0|F 132,50 a16,-20 a86,16|pad:120,108,60,90 pad:120,142,44,0 kneepads:1
cababd|abd|F 97,50 a44,-58 a4,2 a64,78 a3,1|F 97,50 a44,-58 a40,38 a64,78 a3,1|rail:190 fcable:226,178
sidelift|abd|116,169,-90 a78,84 a92,90 a-92,-90 a74,112|116,169,-90 a78,84 a130,128 a-92,-90 a74,112|
admachine|add|F 132,50 a16,-20 a86,16|F 132,50 a16,-20 a16,0|pad:120,108,60,90 pad:120,142,44,0 kneepads:-1
cabadd|add|F 97,50 a44,-58 a28,26 a44,-58 a6,3|F 97,50 a44,-58 a-14,-16 a44,-58 a6,3|fcable:14,178
copen|add|110,152.5,90 a0,92 24,150 - 38,168|110,151.5,89 a0,92 24,150 - 38,167|box:4,160,46,26
sumosq|add|F 99,50 a-16,-20 a30,-4|F 118,50 a-16,-20 a63,-25|one
cabknee|hipf|104,97,2 150,84 a-26,-44 - 106,182|104,97,-3 150,84 a106,14 - 106,182|rail:152 fcable:20,176
march|hipf|106,97,0 a4,10 a2,-3 - 108,182|106,97,0 a4,10 a112,8 - 108,182|
slraise|hipf|125,174,-90 a88,92 a94,94 - 158,182|125,174,-90 a88,92 a134,134 - 158,182|
bwsquat|quad|108,97,4 a10,14 112,182|84,140,36 a86,90 112,182|
frontsq|quad|106,97,2 a78,-102 ${STAND}|86,140,24 a58,-124 ${STAND}|barfront
nordic|ham|110,135,0 a30,140 68,180|145,153,55 a30,120 68,180|pad:102,185,44,0 shin
tibraise|shin|90,99,-4 a2,8 112,182|90,99,-4 a2,8 112,182|wall:66 toes:0,38
dbtib|shin|92,138,0 a-6,12 138,178|92,138,0 a-6,12 138,178|${SEAT} toes:-16,24 toedb
heelwalk|shin|106,97,0 a14,24 128,180 - 86,180|106,97,0 a-12,8 86,180 - 128,180|toes:24,24`;

type Pair = [number, number];
export type Limb = { to: Pair } | { bones: Pair };
export interface Pose { front: boolean; hip: Pair; lean: number; torso: number; arm: Limb; leg: Limb; arm2: Limb; leg2: Limb }
export interface Move { lit: string; start: Pose; end: Pose; props: [kind: string, n: number[]][] }

const numbers = (t: string) => t.split(',').map(Number);
const limb = (t: string | undefined, or: Limb): Limb => (!t || t === '-' ? or : t[0] === 'a' ? { bones: numbers(t.slice(1)) as Pair } : { to: numbers(t) as Pair });
function pose(text: string): Pose {
  const w = text.split(' '), front = w[0] === 'F', none: Limb = { bones: [0, 0] };
  if (front) {
    const [y, torso, lean = 0] = numbers(w[1]), arm = limb(w[2], none), leg = limb(w[3], { bones: [5, 2] });
    return { front, hip: [120, y], lean, torso, arm, leg, arm2: limb(w[4], arm), leg2: limb(w[5], leg) };
  }
  const [x, y, lean] = numbers(w[0]), arm = limb(w[1], none), leg = limb(w[2], none);
  return { front, hip: [x, y], lean, torso: 50, arm, leg, arm2: limb(w[3], arm), leg2: limb(w[4], leg) };
}
export const MOVES: Record<string, Move> = Object.fromEntries(
  RAW.trim().split('\n').map((line) => {
    const [id, lit, start, end, props] = line.split('|');
    return [id, { lit, start: pose(start), end: pose(end), props: props.split(' ').filter(Boolean).map((p) => { const [k, n = ''] = p.split(':'); return [k, n ? numbers(n) : []]; }) }];
  }),
);
