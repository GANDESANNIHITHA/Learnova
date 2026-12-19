// Good and bad habits. `name`: the rule the child says, `doing`: how the quiz asks about it, `fact`: why, `act`: what the teacher acts out.
const good = (id, name, emoji, doing, act, fact) => ({ id, name, emoji, doing, act, fact, habit: 'good' })
const bad = (id, name, emoji, doing, fact, act = 'nono') => ({ id, name, emoji, doing, act, fact, habit: 'bad' })

export const HABITS = [
  good('teeth', 'brush your teeth', '🪥', 'Brushing your teeth in the morning and at night', 'brush', 'Brushing keeps your teeth strong and white.'),
  bad('hitting', 'no hitting', '👊', 'Hitting or pushing someone', 'Hitting hurts. Use kind words when you are angry.'),
  good('hands', 'wash your hands', '🧼', 'Washing your hands before you eat', 'wash', 'Soap washes away the germs that make us sick.'),
  good('please', 'say please and thank you', '🙏', 'Saying please and thank you', 'hug', 'Kind words make everyone feel happy.'),
  bad('litter', 'no littering', '🗑️', 'Throwing trash on the ground', 'Trash hurts animals and makes our world dirty. Put it in the bin.'),
  good('share', 'share your toys', '🧸', 'Sharing your toys with a friend', 'show', 'Sharing makes play more fun and helps you make friends.'),
  bad('shouting', 'no shouting', '📢', 'Shouting at people', 'Shouting can scare others. Use a soft, kind voice.'),
  good('tidy', 'tidy up your toys', '📦', 'Putting your toys away after you play', 'pickup', 'A tidy room is safe, and you can find your toys again.'),
  good('fruit', 'eat fruits and vegetables', '🥦', 'Eating fruits and vegetables', 'eat', 'They help you grow strong and stay well.'),
  bad('candy', 'no more candy', '🍬', 'Eating lots and lots of candy every day', 'Too much sugar makes holes in your teeth. A little treat sometimes is fine.'),
  good('water', 'drink your water', '💧', 'Drinking water when you are thirsty', 'stand', 'Your body needs water to play, think and grow.'),
  good('sleep', 'go to bed on time', '🛏️', 'Going to bed on time', 'sleep', 'Sleep helps you grow and feel happy in the morning.'),
  bad('screen', 'no more screen time', '📺', 'Watching a screen all day long', 'Your eyes and body need a rest. Go and play outside.'),
  good('cough', 'cover your cough', '🤧', 'Covering your mouth when you cough or sneeze', 'hide', 'It stops germs from jumping to other people. Use your elbow.'),
  bad('lying', 'no telling lies', '🤥', 'Telling a lie', 'People trust you when you tell the truth, even when it is hard.'),
  good('listen', 'listen when others talk', '👂', 'Listening when someone is talking', 'listen', 'Listening shows you care, and you learn new things.'),
  good('help', 'help at home', '🧹', 'Helping your family at home', 'pickup', 'Many hands make the work quick and fun.'),
  bad('grabbing', 'no grabbing', '✋', 'Grabbing a toy from a friend', 'Ask first, then wait for your turn.'),
  good('bath', 'take a bath', '🛁', 'Taking a bath to keep clean', 'wash', 'A clean body feels fresh and keeps germs away.'),
  bad('nails', 'no biting your nails', '💅', 'Biting your nails', 'Nails hide germs, and biting can hurt your fingers.'),
  good('road', 'hold hands to cross the road', '🚸', 'Holding a grown-up’s hand to cross the road', 'march', 'Cars move fast. Stop, look and hold hands to stay safe.'),
  bad('tap', 'no wasting water', '🚰', 'Leaving the tap running', 'Water is precious. Turn the tap off when you finish.'),
  good('sorry', 'say sorry', '💛', 'Saying sorry when you make a mistake', 'hug', 'Everyone makes mistakes. Saying sorry helps to fix them.'),
  bad('walls', 'no drawing on walls', '🖍️', 'Drawing on the walls', 'Walls are hard to clean. Draw your lovely pictures on paper.'),
  good('exercise', 'play and exercise', '🏃', 'Running and playing outside', 'run', 'Moving makes your heart and muscles strong.'),
  bad('nose', 'no picking your nose', '👃', 'Picking your nose', 'It spreads germs. Use a tissue, then wash your hands.'),
  good('pets', 'be kind to animals', '🐶', 'Being gentle with animals', 'hug', 'Animals have feelings too.'),
  bad('teasing', 'no teasing', '😢', 'Laughing at someone to make them sad', 'Words can hurt. Say something nice instead.'),
]
