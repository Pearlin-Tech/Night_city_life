/** Twelve original stories. Index = building * 3 + floor. */

export type Clue = { name: string; text: string };
export type Choice = { label: string; reply: string; best?: boolean };
export type Story = {
  floorLabel: string;
  title: string;
  resident: string;
  hook: string;
  clues: [Clue, Clue, Clue]; // the third is an "echo": only the Lens can see it
  opening: string;
  question: string;
  choices: Choice[];
  epilogue: string;
};

export const BUILDING_NAMES = ["Moon Noodle House", "Aster Apartments", "Pixel Kiln Arcade", "Silver Halide Studio"];

export const STORIES: Story[] = [
  {
    floorLabel: "1F · Kitchen",
    title: "The Last Bowl",
    resident: "Ren, the cook",
    hook: "Ren sets out three bowls every night. Only two are ever eaten.",
    clues: [
      { name: "Order slip", text: "“One moon ramen, extra scallion. For Jun. Always at 12:40.” The date is seven months old." },
      { name: "Cold mug", text: "A red mug nobody has washed, turned so the chip faces the wall." },
      { name: "Echo: delivery box", text: "Through the lens a young courier laughs: “Old man, save me one. I’m taking the night train job.”" },
    ],
    opening: "“You can see it too? Then you know I’m not waiting for a customer.”",
    question: "Ren asks: “Should I stop setting out the third bowl?”",
    choices: [
      { label: "Keep it, and write to Jun tonight.", best: true, reply: "Ren dries their hands, takes a pen, and for the first time in seven months writes more than an order." },
      { label: "Yes. Let the bowl go.", reply: "Ren puts the bowl away. The kitchen is tidier, and quieter than they can bear for long." },
      { label: "Eat it yourself so it isn’t wasted.", reply: "Ren laughs despite everything. “Greedy little night walker.” It helps, a little." },
    ],
    epilogue: "A postcard arrives from the end of the night line: “Save me one.”",
  },
  {
    floorLabel: "2F · Night shift",
    title: "Twenty-Six Hours",
    resident: "Ines, a nurse",
    hook: "Ines has been home for an hour and has not taken off their shoes.",
    clues: [
      { name: "Blue mug", text: "Coffee, reheated three times. A sticky note: “Sleep is a medicine too.”" },
      { name: "Pager", text: "Silent. Ines still checks it every forty seconds." },
      { name: "Echo: a child’s note", text: "“Thank you for holding my hand when the machine was loud.” It never left their pocket." },
    ],
    opening: "“I keep replaying the one I couldn’t fix.”",
    question: "What do you tell Ines?",
    choices: [
      { label: "Read the note in your pocket.", best: true, reply: "Ines reads it twice. Their shoulders finally come down. The shoes come off." },
      { label: "You did everything you could.", reply: "Ines nods politely. They have said that sentence to others too many times to hear it." },
      { label: "Just sleep it off.", reply: "Ines lies down with their eyes open. Rest comes, but slowly." },
    ],
    epilogue: "The window goes dark at last. Upstairs, a slow piano begins, very softly.",
  },
  {
    floorLabel: "3F · Music room",
    title: "The Quiet Key",
    resident: "Aurel, a pianist",
    hook: "Somewhere in this room a melody stops at the same bar every night.",
    clues: [
      { name: "Framed photo", text: "A duet. Two benches, four hands. One person has been carefully folded out of sight." },
      { name: "Loose score", text: "Bar 17 is scratched through so hard the paper tore." },
      { name: "Echo: metronome box", text: "A voice, amused: “You always rush bar 17. Rush it. I’ll catch up.”" },
    ],
    opening: "“Without my partner the piece is wrong. So I don’t play it.”",
    question: "Aurel waits with one hand above the keys.",
    choices: [
      { label: "Play it wrong. Rush bar 17.", best: true, reply: "Aurel rushes it, stumbles, laughs, and keeps going all the way to the end." },
      { label: "Write a new piece instead.", reply: "Aurel sketches eight new bars. Good ones. The old song stays on the stand." },
      { label: "Close the lid and rest.", reply: "The lid closes gently. Some songs can wait another season." },
    ],
    epilogue: "The whole street hears it. Down in the kitchen, Ren stops to listen.",
  },
  {
    floorLabel: "1F · Laundromat",
    title: "Lost in the Spin",
    resident: "Ba, the attendant",
    hook: "Dryer six has held the same coat for a week.",
    clues: [
      { name: "Unsent letter", text: "“Dear Grandmother in 3F, I broke your teacup and I was too scared to say.” No name, only a drawn star." },
      { name: "Blue parcel", text: "A new teacup, wrapped badly, bought with a jar of coins." },
      { name: "Echo: a yellow token", text: "A small hand drops the letter behind the folding table and runs." },
    ],
    opening: "“People leave things here they can’t carry upstairs.”",
    question: "What should Ba do with the letter?",
    choices: [
      { label: "Take it up with the parcel, together.", best: true, reply: "Ba wipes their glasses. “Then we’d better not crush the bow.”" },
      { label: "Pin it on the lost-property board.", reply: "It hangs between a lone sock and a key. Someone will see it. Eventually." },
      { label: "Throw it away to spare the child.", reply: "Ba folds it into their apron instead. They could not quite do it." },
    ],
    epilogue: "The star on the letter matches a sticker on a second-floor window.",
  },
  {
    floorLabel: "2F · Kid’s room",
    title: "Launch Window",
    resident: "Pip, age eight",
    hook: "Pip is awake, watching the sky for a plane that lands at dawn.",
    clues: [
      { name: "Model rocket", text: "One fin is glued on crooked. “Dad does fins,” is written on the box." },
      { name: "Drawing", text: "Two stick figures on the moon. One wears an orange work vest." },
      { name: "Echo: voice recorder", text: "“If I’m late, kiddo, launch without me and tell me how high it went.”" },
    ],
    opening: "“If I launch it without Dad, is that like I didn’t wait?”",
    question: "Pip holds the rocket very carefully.",
    choices: [
      { label: "Launch it, and record it for Dad.", best: true, reply: "Pip counts down into the recorder. “…three, two, one. Dad, it went past the lanterns!”" },
      { label: "Wait until Dad is home.", reply: "Pip nods bravely and sets the rocket on the sill, facing up." },
      { label: "Let’s fix the fin first.", reply: "You hold, Pip glues. It is still crooked. Pip says that’s correct." },
    ],
    epilogue: "A red spark rises over the district. A pilot on approach blinks the lights twice.",
  },
  {
    floorLabel: "3F · Garden flat",
    title: "Seven Teacups",
    resident: "Grandmother Oyelaran",
    hook: "Six teacups on the shelf, and a space left for the seventh.",
    clues: [
      { name: "Wedding photo", text: "“Seven cups, for seven days of the week, so we are never without tea.”" },
      { name: "Green mug", text: "Grandmother has been drinking from a gardening mug all week." },
      { name: "Echo: a note", text: "Grandmother’s own handwriting from childhood: “Dear Mama, I broke the blue jug.”" },
    ],
    opening: "“I know who broke it, dear. I am only waiting to be told.”",
    question: "How do you help them both?",
    choices: [
      { label: "Invite the child up for tea first.", best: true, reply: "Grandmother puts the kettle on. “Easier to confess with a biscuit in hand.”" },
      { label: "Tell Grandmother the child’s name.", reply: "Grandmother raises an eyebrow. “That was theirs to give.”" },
      { label: "Say the cat did it.", reply: "Miso looks deeply offended. Grandmother is not fooled for a second." },
    ],
    epilogue: "There are seven cups again. One does not match, and it is Grandmother’s favourite.",
  },
  {
    floorLabel: "1F · Arcade floor",
    title: "Player Two",
    resident: "Kit, a champion",
    hook: "The cabinet’s second joystick is worn smooth, and nobody is allowed to touch it.",
    clues: [
      { name: "Handheld", text: "A save file named US. Last played the week Sol moved away." },
      { name: "Score sheet", text: "Kit’s name holds every record. Kit has crossed them all out." },
      { name: "Echo: token tin", text: "Sol’s voice: “Beat my score and I have to come back and take it off you.”" },
    ],
    opening: "“I’m undefeated. It’s the most boring thing in the world.”",
    question: "Kit offers you the second stick.",
    choices: [
      { label: "Send Sol the new high score.", best: true, reply: "Kit types one word, “Coward?”, and attaches a screenshot. The reply takes nine seconds." },
      { label: "Play as Player Two yourself.", reply: "You lose badly. Kit smiles for the first time tonight." },
      { label: "Unplug and go outside.", reply: "Kit considers it, and compromises by opening the door." },
    ],
    epilogue: "PLAYER 2 HAS ENTERED. Sol’s initials glow on the marquee.",
  },
  {
    floorLabel: "2F · Dev den",
    title: "3 A.M. Deploy",
    resident: "Nova, a developer",
    hook: "The build has failed forty-one times. The forty-second is loading.",
    clues: [
      { name: "Teal mug", text: "Ring stains map the night like tree rings." },
      { name: "Printed stack trace", text: "One line is circled: an off-by-one in the streetlight scheduler." },
      { name: "Echo: an old laptop", text: "Nova’s first program, printing: HELLO, I MADE A THING!!!" },
    ],
    opening: "“If this fails again, half the district wakes up in the dark.”",
    question: "Your advice?",
    choices: [
      { label: "Roll back, sleep, fix it rested.", best: true, reply: "Nova rolls back. The streetlights hold. The bug will still be there at ten, and easier." },
      { label: "Ship it. Now.", reply: "Three lamps flicker out before Nova catches it. A long night gets longer." },
      { label: "Rewrite the whole thing.", reply: "Nova opens a blank file, sees the time, and slowly closes it." },
    ],
    epilogue: "Every lamp on the boulevard burns steady. Nova sleeps beneath a green cursor.",
  },
  {
    floorLabel: "3F · Attic studio",
    title: "The Colour of Home",
    resident: "Vee, a painter",
    hook: "Every canvas here is the same window, and none of them is right.",
    clues: [
      { name: "Gallery letter", text: "“We need the new series by Friday.” It is Sunday." },
      { name: "Paint box", text: "Every tube is used except one warm yellow, still sealed." },
      { name: "Echo: an old photo", text: "A kitchen window glowing yellow, someone calling a child in for dinner." },
    ],
    opening: "“I can paint any city at night. I can’t paint the one I left.”",
    question: "What do you hand Vee?",
    choices: [
      { label: "The sealed yellow.", best: true, reply: "One stroke and the window on the canvas is suddenly lit from inside. Vee cannot speak." },
      { label: "A deadline reminder.", reply: "Vee paints fast and competently, and turns it to the wall." },
      { label: "A blank, black canvas.", reply: "Vee stares into it a long while. Something may come of this." },
    ],
    epilogue: "The new series is titled “Somebody Left a Light On”.",
  },
  {
    floorLabel: "1F · Darkroom",
    title: "Developing",
    resident: "Mara, a photographer",
    hook: "The frames on these walls hold the night’s real photographs.",
    clues: [
      { name: "Contact sheet", text: "Thirty-six shots of the same street corner, each a different weather." },
      { name: "Chemical kit", text: "“Patience: 90 seconds. Do not rock the tray from nerves.”" },
      { name: "Echo: first print", text: "A blurry cat. On the back: “Terrible. Keep it forever.”" },
    ],
    opening: "“Press G any time you’re here to walk the gallery.”",
    question: "“Which photograph is worth keeping?”",
    choices: [
      { label: "The one that remembers a feeling.", best: true, reply: "“Good eye.” Mara pins the blurry cat in the centre of the wall." },
      { label: "The technically perfect one.", reply: "“Lovely. I’d never look at it twice.”" },
      { label: "All of them.", reply: "“Spoken like someone who never paid for film.”" },
    ],
    epilogue: "Mara lends you their lens filters. Your echoes come out sharper.",
  },
  {
    floorLabel: "2F · Archive",
    title: "The Unsent Roll",
    resident: "Old Haru",
    hook: "One roll of film has stayed undeveloped for thirty years.",
    clues: [
      { name: "Portrait", text: "A group of friends under the old lantern gate. Haru is the one holding the camera." },
      { name: "Telegram", text: "“Exhibition refused. Too ordinary.” Kept flat inside a book." },
      { name: "Echo: camera crate", text: "A younger Haru: “Ordinary is the whole point. One day somebody will miss it.”" },
    ],
    opening: "“If it’s bad, I wasted my youth. If it’s good, I wasted the rest.”",
    question: "Haru weighs the roll in one palm.",
    choices: [
      { label: "Develop it together, downstairs.", best: true, reply: "The faces rise slowly in the tray. Haru names every one of them, and weeps, and grins." },
      { label: "Leave it a mystery.", reply: "Haru returns it to the shelf. The telegram stays in the book." },
      { label: "Sell it to a collector.", reply: "Haru snorts. “These people aren’t for sale.”" },
    ],
    epilogue: "The lantern gate in the photo has the same runes as the one at the end of your street.",
  },
  {
    floorLabel: "3F · Observatory",
    title: "Where Gates Come From",
    resident: "Sable, an astronomer",
    hook: "Sable has been charting the rifts. They only open above lit windows.",
    clues: [
      { name: "Violet monitor", text: "A graph: rift activity spikes wherever something is left unsaid." },
      { name: "Star chart", text: "Twelve points, joined, make the shape of the great gate." },
      { name: "Echo: sealed box", text: "Your own voice, somehow: “I woke up tonight because someone needed to listen.”" },
    ],
    opening: "“The gates aren’t invasions, warden. They’re everything this city didn’t say.”",
    question: "“So how do we close the last one?”",
    choices: [
      { label: "Keep listening, door by door.", best: true, reply: "Sable marks the twelfth star. “Then the Great Gate will have nothing left to feed on.”" },
      { label: "Seal it by force.", reply: "“Try it,” says Sable gently, “and it opens somewhere quieter.”" },
      { label: "Leave it. It’s pretty.", reply: "“It is,” admits Sable. “That’s part of the problem.”" },
    ],
    epilogue: "The twelfth star lights. East, the Great Gate begins to hum.",
  },
];

export const RANKS = [
  { letter: "E", seals: 0, title: "Newly Awake" },
  { letter: "D", seals: 2, title: "Door Knocker" },
  { letter: "C", seals: 4, title: "Night Listener" },
  { letter: "B", seals: 7, title: "Lantern Keeper" },
  { letter: "A", seals: 10, title: "Gate Warden" },
  { letter: "S", seals: 12, title: "Dawn Bringer" },
];

/** Seals needed before the lift will stop at a floor. */
export const FLOOR_LOCK = [0, 2, 5];
