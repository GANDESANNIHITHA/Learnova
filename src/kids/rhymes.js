// Kids Zone rhymes and poems. Each line is [words, action, picture, spoken]:
//   action: what the anime teacher does and the child copies (a key in actions.js), picture: emoji shown beside the teacher,
//   spoken (only when needed): how the line is read aloud, e.g. so "A" is said as a letter.
// `grades`: first and last grade that sees it (Kindergarten is 0). `pairs`: its rhyming words, used in the rhyming quiz.
export const GROUPS = [
  { id: 'letters', title: 'Alphabet rhymes', emoji: '🔤' },
  { id: 'animals', title: 'Animal rhymes', emoji: '🐾' },
  { id: 'counting', title: 'Counting rhymes', emoji: '🔢' },
  { id: 'nature', title: 'Nature rhymes', emoji: '🌿' },
  { id: 'habits', title: 'Good habits rhymes', emoji: '🪥' },
  { id: 'action', title: 'Action rhymes', emoji: '🙌' },
  { id: 'poems', title: 'More rhymes and poems', emoji: '📖' },
]

const ROWS = [
  // Alphabet
  { id: 'alphabet-parade', title: 'The Alphabet Parade', emoji: '🥁', group: 'letters', friend: 'sora', pairs: 'red-ahead tight-right fish-wish', lines: [
    ['A is for apple, shiny and red,', 'eat', '🍎', 'Letter A is for apple, shiny and red,'],
    ['B is for ball that bounces ahead.', 'bounce', '⚽'],
    ['C is for cat that curls up tight,', 'cat', '🐱'],
    ['D is for duck that swims just right.', 'swim', '🦆'],
    ['E is for egg and F is for fish,', 'swim', '🥚🐟'],
    ['G is for garden with flowers to wish.', 'grow', '🌷'],
    ['Letters are friends, come sing with me,', 'sing', '🎶'],
    ['Let’s learn our ABC!', 'clap', '🔤'] ] },
  { id: 'letters-all-around', title: 'Letters All Around', emoji: '🔤', group: 'letters', friend: 'hana', pairs: 'along-song know-grow', lines: [
    ['A, B, C, come along,', 'march', '🅰️🅱️'],
    ['Let’s sing the alphabet song.', 'sing', '🎵'],
    ['D, E, F and G,', 'clap', '🔠'],
    ['Letters are as fun as can be.', 'jump', '🎈'],
    ['H, I, J, K, L, M,', 'march', '🔡'],
    ['Say each letter once again.', 'listen', '🗣️'],
    ['N to Z, now we know,', 'point', '💡'],
    ['Watch our letter garden grow!', 'grow', '🌻'] ] },
  { id: 'vowel-friends', title: 'Vowel Friends', emoji: '🗣️', group: 'letters', friend: 'mimi', pairs: 'hey-play sound-around', lines: [
    ['A and E and I and O,', 'count', '🅰️', 'A, and E, and I, and O,'],
    ['U are vowels, now we know.', 'point', '💡'],
    ['A says hello, E says hey,', 'wave', '👋', 'Letter A says hello, letter E says hey,'],
    ['I and O come out to play.', 'jump', '🛝'],
    ['U joins in with a happy sound,', 'sing', '🎶'],
    ['Vowel friends are all around!', 'hug', '🤗'] ] },
  { id: 'letter-sounds', title: 'Letter Sounds', emoji: '👂', group: 'letters', friend: 'kai', pairs: 'sound-around', lines: [
    ['B says buh, like a bouncing ball,', 'bounce', '⚽'],
    ['M says mmm, like a yummy meal.', 'eat', '🍲'],
    ['S says sss, like a snake in the grass,', 'sway', '🐍'],
    ['T says tuh, like a train rushing past.', 'march', '🚂'],
    ['Listen closely, try each sound,', 'listen', '👂'],
    ['Letter sounds are all around.', 'turn', '🔤'] ] },
  { id: 'abc-garden', title: 'My ABC Garden', emoji: '🌳', group: 'letters', friend: 'riku', pairs: 'bee-tree snail-trail', lines: [
    ['A little apple, B little bee,', 'fly', '🍎🐝', 'Letter A, little apple. Letter B, little bee.'],
    ['C little caterpillar climbing a tree.', 'climb', '🐛🌳', 'Letter C, little caterpillar, climbing a tree.'],
    ['D little daisy, E little snail,', 'grow', '🌼🐌', 'Letter D, little daisy. Letter E, little snail.'],
    ['F little butterfly following a trail.', 'fly', '🦋', 'Letter F, little butterfly, following a trail.'],
    ['Letters bloom for you and me,', 'grow', '🌸'],
    ['In our lovely ABC tree.', 'reach', '🌳'] ] },
  // Animals
  { id: 'little-cat', title: 'The Little Cat', emoji: '🐱', group: 'animals', friend: 'mimi', pairs: 'neat-street say-day', lines: [
    ['Little cat with paws so neat,', 'cat', '🐱'],
    ['Tiptoe, tiptoe, down the street.', 'tiptoe', '🐾'],
    ['Purr, purr, softly say,', 'cat', '😺'],
    ['Then curl up and sleep all day.', 'sleep', '💤'] ] },
  { id: 'happy-puppy', title: 'The Happy Puppy', emoji: '🐶', group: 'animals', friend: 'riku', pairs: 'tail-trail high-sky', lines: [
    ['My little puppy wags his tail,', 'wag', '🐶'],
    ['Runs through the garden, follows the trail.', 'run', '🐾'],
    ['He gives a bark and jumps up high,', 'jump', '🐕'],
    ['Then rests beneath the big blue sky.', 'sleep', '🌤️'] ] },
  { id: 'five-little-ducks', title: 'Five Little Ducks', emoji: '🦆', group: 'animals', friend: 'hana', pairs: 'play-away quack-back', lines: [
    ['Five little ducks went out to play,', 'duck', '🦆🦆🦆🦆🦆'],
    ['Over the hills and far away.', 'march', '⛰️'],
    ['Mother duck called, “Quack, quack, quack!”', 'duck', '🦆'],
    ['Five little ducks came waddling back.', 'duck', '🦆🦆🦆🦆🦆'],
    ['They splashed in the pond and swam in a line,', 'swim', '💦'],
    ['Then came home when it was supper time.', 'eat', '🍲'] ] },
  { id: 'little-sheep', title: 'Baa, Baa, Little Sheep', emoji: '🐑', group: 'animals', friend: 'sora', pairs: 'toes-flows', lines: [
    ['Baa, baa, little sheep,', 'sing', '🐑'],
    ['In the meadow, soft and sweet.', 'sway', '🌾'],
    ['Woolly coat and curly toes,', 'toes', '🧶'],
    ['Where the gentle river flows.', 'sway', '🏞️'] ] },
  { id: 'busy-bee', title: 'The Busy Bee', emoji: '🐝', group: 'animals', friend: 'hana', pairs: 'free-be', lines: [
    ['Busy bee goes buzz, buzz, buzz,', 'fly', '🐝'],
    ['Visiting flowers just because.', 'point', '🌸🌼'],
    ['Collecting nectar, flying free,', 'fly', '🍯'],
    ['What a busy bee can be!', 'clap', '🐝'] ] },
  // Counting
  { id: 'touch-your-shoe', title: 'One, Two, Touch Your Shoe', emoji: '👟', group: 'counting', friend: 'kai', pairs: 'two-shoe six-sticks eight-straight', lines: [
    ['One, two, touch your shoe,', 'toes', '1️⃣2️⃣👟'],
    ['Three, four, tap the floor.', 'stamp', '3️⃣4️⃣'],
    ['Five, six, pick up sticks,', 'pickup', '5️⃣6️⃣'],
    ['Seven, eight, stand up straight.', 'stand', '7️⃣8️⃣'],
    ['Nine, ten, count again!', 'clap', '9️⃣🔟'] ] },
  { id: 'five-little-stars', title: 'Five Little Stars', emoji: '🌟', group: 'counting', friend: 'hana', pairs: 'night-bright cloud-aloud five-alive', lines: [
    ['Five little stars shine in the night,', 'twinkle', '⭐⭐⭐⭐⭐'],
    ['One twinkles softly, one shines bright.', 'twinkle', '✨'],
    ['One slips behind a silver cloud,', 'hide', '☁️'],
    ['Four shine on and sing aloud.', 'sing', '⭐⭐⭐⭐'],
    ['Count them slowly, one to five,', 'count', '🖐️'],
    ['Stars make the dark sky come alive.', 'reach', '🌌'] ] },
  { id: 'ten-tiny-fingers', title: 'Ten Tiny Fingers', emoji: '👐', group: 'counting', friend: 'mimi', pairs: 'clap-tap below-slow', lines: [
    ['Ten tiny fingers clap, clap, clap,', 'clap', '👏'],
    ['Ten tiny fingers tap, tap, tap.', 'tap', '👐'],
    ['Ten little toes wiggle below,', 'wiggletoes', '🦶'],
    ['Now count them slowly, nice and slow.', 'count', '🔟'] ] },
  { id: 'three-little-frogs', title: 'Three Little Frogs', emoji: '🐸', group: 'counting', friend: 'riku', pairs: 'log-frog leap-sweep', lines: [
    ['One little frog sat on a log,', 'sit', '🐸'],
    ['Two little frogs joined the first frog.', 'hop', '🐸🐸'],
    ['Three little frogs gave a leap,', 'hop', '🐸🐸🐸'],
    ['Into the pond, splash! What a sweep!', 'swim', '💦'] ] },
  { id: 'count-and-jump', title: 'Count and Jump', emoji: '🤸', group: 'counting', friend: 'kai', pairs: 'down-town more-floor today-play', lines: [
    ['One jump up, two jumps down,', 'jump', '1️⃣2️⃣'],
    ['Three turns round and round the town.', 'turn', '3️⃣'],
    ['Four big claps, five steps more,', 'clap', '4️⃣5️⃣'],
    ['Six little hops across the floor.', 'hop', '6️⃣'],
    ['Count as you move, have fun today,', 'march', '🎉'],
    ['Numbers help us learn and play!', 'sing', '🔢'] ] },
  // Nature
  { id: 'hello-sunshine', title: 'Hello, Sunshine', emoji: '☀️', group: 'nature', friend: 'hana', pairs: 'warm-storm tree-me', lines: [
    ['Hello, sunshine, bright and warm,', 'sun', '☀️'],
    ['Wake the flowers after the storm.', 'grow', '🌷'],
    ['Gold in the sky, light on the tree,', 'reach', '🌳'],
    ['Good morning, sunshine, smile at me.', 'smile', '😊'] ] },
  { id: 'raindrop-dance', title: 'Raindrop Dance', emoji: '🌧️', group: 'nature', friend: 'mimi', pairs: 'ground-sound there-everywhere', lines: [
    ['Raindrops tapping on the ground,', 'rain', '🌧️'],
    ['Pitter-patter is the sound.', 'tap', '💧'],
    ['Little puddles here and there,', 'stamp', '💦'],
    ['Fresh, clean raindrops everywhere.', 'turn', '☔'] ] },
  { id: 'little-seed', title: 'The Little Seed', emoji: '🌱', group: 'nature', friend: 'riku', pairs: 'ground-sound', lines: [
    ['A little seed slept in the ground,', 'sleep', '🌰'],
    ['No one heard a tiny sound.', 'listen', '🤫'],
    ['Sunshine warmed it, raindrops fell,', 'rain', '☀️🌧️'],
    ['Up came a sprout—hello, hello!', 'grow', '🌱'] ] },
  { id: 'the-wind', title: 'The Wind', emoji: '🍃', group: 'nature', friend: 'kai', pairs: 'green-seen air-everywhere', lines: [
    ['Whoosh goes the wind through leaves so green,', 'wind', '🍃'],
    ['It dances where the trees are seen.', 'sway', '🌳'],
    ['It spins a kite up in the air,', 'turn', '🪁'],
    ['And gently tickles everywhere.', 'tickle', '🌬️'] ] },
  { id: 'moonlight-song', title: 'Moonlight Song', emoji: '🌙', group: 'nature', friend: 'sora', pairs: 'sky-by deep-asleep', lines: [
    ['Silver moon up in the sky,', 'sun', '🌕', 'Silver moon, up in the sky,'],
    ['Watching little clouds float by.', 'sway', '☁️'],
    ['Stars are sparkling, night is deep,', 'twinkle', '✨'],
    ['Close your eyes and fall asleep.', 'sleep', '😴'] ] },
  // Good habits
  { id: 'brush-brush-brush', title: 'Brush, Brush, Brush', emoji: '🪥', group: 'habits', friend: 'mimi', pairs: 'teeth-underneath side-wide', lines: [
    ['Brush, brush, brush your teeth,', 'brush', '🦷'],
    ['Morning, night, and underneath.', 'brush', '🌞🌙'],
    ['Up and down and side to side,', 'brush', '↕️↔️'],
    ['Keep your happy smile so wide.', 'smile', '😁'] ] },
  { id: 'wash-your-hands', title: 'Wash Your Hands', emoji: '🧼', group: 'habits', friend: 'kai', pairs: 'too-you', lines: [
    ['Rub your hands with soap and water,', 'wash', '🧼'],
    ['Clean each finger, every quarter.', 'wash', '🫧'],
    ['Rinse them well and dry them too,', 'shake', '🚿'],
    ['Clean little hands are good for you.', 'show', '👐'] ] },
  { id: 'tidy-up-time', title: 'Tidy-Up Time', emoji: '🧸', group: 'habits', friend: 'riku', pairs: 'row-know', lines: [
    ['Toys go back into the box,', 'pickup', '🧸📦'],
    ['Books stand neatly in a row.', 'stand', '📚'],
    ['Put things where they belong,', 'pickup', '🗄️'],
    ['Tidying up can be fun, you know!', 'clap', '✨'] ] },
  { id: 'please-and-thank-you', title: 'Please and Thank You', emoji: '💛', group: 'habits', friend: 'sora', pairs: 'too-you share-care', lines: [
    ['Please is kind and thank you too,', 'hug', '🙏'],
    ['Lovely words for me and you.', 'show', '💬'],
    ['When I ask or when I share,', 'show', '🍪'],
    ['Kind words show that I care.', 'hug', '💛'] ] },
  { id: 'healthy-little-me', title: 'Healthy Little Me', emoji: '🍎', group: 'habits', friend: 'hana', pairs: 'day-play', lines: [
    ['Eat a fruit and drink some water,', 'eat', '🍎💧'],
    ['Rest and play, then move a little farther.', 'run', '🏃'],
    ['Wash and sleep and smile each day,', 'sleep', '🧼😴'],
    ['Healthy habits help us play.', 'jump', '💪'] ] },
  // Actions
  { id: 'clap-your-hands', title: 'Clap Your Hands', emoji: '👏', group: 'action', friend: 'kai', pairs: 'three-me floor-more', lines: [
    ['Clap your hands, one, two, three,', 'clap', '👏'],
    ['Turn around and smile at me.', 'turn', '😊'],
    ['Stamp your feet upon the floor,', 'stamp', '👣'],
    ['Wave hello and clap some more!', 'waveclap', '👋👏'] ] },
  { id: 'head-shoulders', title: 'Head, Shoulders, Knees and Toes', emoji: '🧍', group: 'action', friend: 'riku', pairs: 'toes-nose sky-high', lines: [
    ['Touch your head and touch your toes,', 'headtoes', '🙆👣'],
    ['Touch your knees and touch your nose.', 'kneesnose', '🦵👃'],
    ['Stretch your arms up to the sky,', 'reach', '🌤️'],
    ['Bend down low, then stand up high.', 'bend', '↕️'] ] },
  { id: 'if-youre-happy', title: 'If You’re Happy', emoji: '😄', group: 'action', friend: 'hana', pairs: 'know-show', lines: [
    ['If you’re happy, clap your hands,', 'clap', '👏'],
    ['If you’re happy, clap your hands.', 'clap', '👏'],
    ['If you’re happy and you know it,', 'smile', '😄'],
    ['Let your happy feeling show it,', 'jump', '🎉'],
    ['If you’re happy, clap your hands!', 'clap', '👏'] ] },
  { id: 'reach-up-high', title: 'Reach Up High', emoji: '🙌', group: 'action', friend: 'sora', pairs: 'sky-goodbye right-might', lines: [
    ['Reach up high and touch the sky,', 'reach', '☁️'],
    ['Bend down low and wave goodbye.', 'bendwave', '👋'],
    ['Stretch to the left, stretch to the right,', 'stretch', '↔️'],
    ['Shake your hands with all your might.', 'shake', '👐'] ] },
  { id: 'marching-feet', title: 'Marching Feet', emoji: '🥁', group: 'action', friend: 'mimi', pairs: 'line-fine seat-feet', lines: [
    ['Left foot, right foot, march in a line,', 'march', '👣'],
    ['Move your feet and you’ll feel fine.', 'march', '😀'],
    ['Turn around and take a seat,', 'turnsit', '🪑'],
    ['Now rest your busy marching feet!', 'sit', '😌'] ] },
  // Written for Learnova, matched to a grade
  { id: 'counting-stars', title: 'Counting Stars', emoji: '⭐', group: 'poems', friend: 'hana', grades: [0, 1], pairs: 'play-hooray moon-tune bright-night', lines: [
    ['One little star peeks out to play,', 'twinkle', '⭐'], ['Two little stars now say hooray!', 'jump', '⭐⭐'], ['Three little stars hop over the moon,', 'hop', '⭐⭐⭐🌙'],
    ['Four little stars all hum a tune.', 'sing', '⭐⭐⭐⭐'], ['Five little stars are shining bright,', 'twinkle', '⭐⭐⭐⭐⭐'], ['Close your eyes now. Stars, good night!', 'sleep', '😴'] ] },
  { id: 'rainbow-friends', title: 'Rainbow Friends', emoji: '🌈', group: 'poems', friend: 'mimi', grades: [0, 1], pairs: 'shoe-blue pad-glad say-day', lines: [
    ['Red is a ladybug on my shoe,', 'toes', '🐞'], ['The big, wide sky is painted blue.', 'sun', '🌤️'], ['Green is a frog on a lily pad,', 'hop', '🐸'],
    ['Yellow is sunshine that makes me glad.', 'smile', '☀️'], ['Purple and pink come out to say:', 'wave', '🌸'], ['Let us make rainbows every day!', 'reach', '🌈'] ] },
  { id: 'fruit-bop', title: 'Fruit Basket Bop', emoji: '🧺', group: 'poems', friend: 'riku', grades: [0, 2], pairs: 'red-head down-town string-sing', lines: [
    ['Apple, apple, round and red,', 'eat', '🍎'], ['Wear a leaf upon your head!', 'head', '🍃'], ['Banana, banana, peel it down,', 'bend', '🍌'],
    ['Best yellow smile in all the town!', 'smile', '😊'], ['Cherry, cherry, two on a string,', 'show', '🍒'], ['Hear the happy fruit bowl sing!', 'sing', '🧺'] ] },
  { id: 'sleepy-cat', title: 'Sleepy Little Cat', emoji: '🐈', group: 'poems', friend: 'mimi', grades: [0, 2], pairs: 'mat-hat purr-fur peep-asleep', lines: [
    ['A sleepy cat sat on my mat,', 'sit', '🐈'], ['She wore a tiny purple hat.', 'head', '🎩'], ['She gave a yawn, she gave a purr,', 'cat', '🥱'],
    ['She curled up in her coat of fur.', 'hug', '🐈'], ['Tiptoe, tiptoe, do not peep,', 'tiptoe', '🤫'], ['The little cat is fast asleep.', 'sleep', '💤'] ] },
  { id: 'number-train', title: 'The Number Train', emoji: '🚂', group: 'poems', friend: 'kai', grades: [1, 3], pairs: 'track-back wheels-squeals done-fun', lines: [
    ['The number train rolls down the track,', 'march', '🚂'], ['With ten red cars along its back.', 'count', '🚃'], ['Ten and ten are twenty wheels,', 'turn', '🛞'],
    ['Hear how loud the whistle squeals!', 'listen', '📣'], ['Count by tens, we are nearly done,', 'count', '🔟'], ['One hundred wheels have had their fun!', 'jump', '💯'] ] },
  { id: 'rain-on-the-roof', title: 'Rain on the Roof', emoji: '🌧️', group: 'poems', friend: 'hana', grades: [2, 4], pairs: 'fall-wall street-beat away-day', lines: [
    ['Pitter and patter, the raindrops fall,', 'rain', '🌧️'], ['Tapping their toes on the garden wall.', 'tap', '🧱'], ['They fill up the puddles, they polish the street,', 'stamp', '💦'],
    ['They drum on the roof with a tickety beat.', 'tap', '🥁'], ['And when they are tired, the clouds drift away,', 'wind', '☁️'], ['And leave us a rainbow to end the day.', 'sun', '🌈'] ] },
  { id: 'mango-tree', title: 'The Mango Tree', emoji: '🥭', group: 'poems', friend: 'riku', grades: [2, 4], pairs: 'tree-me fear-year fair-there', lines: [
    ['Behind our house there stands a tree,', 'grow', '🏡🌳'], ['With golden mangoes, just for me.', 'eat', '🥭'], ['A parrot thinks they are his, I fear,', 'fly', '🦜'],
    ['He picks the sweetest ones each year.', 'pickup', '🥭'], ['So now we share, and that is fair:', 'show', '🤝'], ['The low for me, the high up there.', 'reach', '🌳'] ] },
  { id: 'what-zero-can-do', title: 'What Zero Can Do', emoji: '0️⃣', group: 'poems', friend: 'kai', grades: [3, 5], pairs: 'all-small then-ten line-fine', lines: [
    ['Said Zero, “I am nothing at all,', 'show', '0️⃣'], ['So round and so empty, so quiet and small.”', 'sit', '⭕'], ['But One said, “Stand next to me, then,', 'wave', '1️⃣'],
    ['Together, my friend, we are suddenly ten!”', 'jump', '🔟'], ['Another zero ran up to the line,', 'run', '0️⃣'], ['And a hundred looked back, feeling perfectly fine.', 'smile', '💯'] ] },
  { id: 'moon-mountain', title: 'Moon over the Mountain', emoji: '🌕', group: 'poems', friend: 'sora', grades: [4, 5], pairs: 'still-hill light-night say-gray', lines: [
    ['The moon climbs slowly, silver and still,', 'climb', '🌕'], ['A lantern hung over the sleeping hill.', 'reach', '🏮'], ['The river below holds a piece of its light,', 'sway', '🏞️'],
    ['And carries it softly all through the night.', 'show', '✨'], ['The owls ask questions the wind will not say,', 'listen', '🦉'], ['And the mountain keeps dreaming till morning turns gray.', 'sleep', '⛰️'] ] },
  { id: 'try-again', title: 'One More Try', emoji: '💪', group: 'poems', friend: 'kai', grades: [3, 5], pairs: 'low-go string-fling fly-try', lines: [
    ['My kite fell down, I felt so low,', 'bend', '🪁'], ['The wind had nowhere left to go.', 'sway', '🍃'], ['I fixed the tail, I tied the string,', 'tap', '🪢'],
    ['I gave the sky another fling.', 'reach', '☁️'], ['It wobbled, dipped, then learned to fly,', 'fly', '🪁'], ['And all it took was one more try.', 'jump', '💪'] ] },
]

export const RHYMES = ROWS.map((r) => ({ grades: [0, 5], ...r, pairs: r.pairs.split(' ').map((p) => p.split('-')),
  lines: r.lines.map(([text, act, pic, spoken]) => ({ text, act, pic, spoken: spoken ?? text })) }))

// Every quiz word, grouped by how it ends, so a wrong answer never really rhymes.
export const SOUNDS = [
  'play hooray say day away gray today hey', 'bright night light right tight might', 'red head ahead', 'string sing fling', 'fish wish', 'along song',
  'know grow low go below slow row show', 'sound around ground', 'bee tree me free be three', 'snail trail tail', 'neat street beat seat feet', 'high sky by goodbye fly try',
  'quack back track', 'toes flows nose', 'two shoe blue too you', 'six sticks', 'eight straight', 'cloud aloud', 'five alive', 'clap tap', 'log frog', 'leap sweep deep asleep peep',
  'down town', 'more floor', 'warm storm', 'there everywhere air fair share care', 'green seen', 'teeth underneath', 'side wide', 'moon tune', 'pad glad', 'mat hat', 'purr fur',
  'wheels squeals', 'done fun', 'fall wall all small', 'fear year', 'then ten', 'line fine', 'still hill',
].map((s) => s.split(' '))
