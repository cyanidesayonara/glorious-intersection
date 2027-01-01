// What a perfect shift is worth. One for each shift, by the shift's id.
export interface Prize { name: string; text: string }
export const PRIZES: Record<string, Prize> = {
  first: { name: 'A paper clip', text: 'It used to hold some very important papers together. We have lost the papers.' },
  rush: { name: 'A rubber band', text: 'A minister stretched it once. Please do not stretch it any further.' },
  silence: { name: 'A button', text: 'It came off a coat. The coat went to somebody else.' },
  press: { name: 'A pencil', text: 'The journalist left it behind. There is about one word left in it.' },
  crossing: { name: 'A bus ticket', text: 'It is good for one day. The day was in May.' },
  fog: { name: 'A marble', text: 'You can see right through it. Nothing else was that clear today.' },
  gym: { name: 'A lump of sugar', text: 'It is for energy. Do not eat it. We will be counting.' },
  motorcade: { name: 'A pebble', text: 'The motorcade drove over it. It did not complain, and neither did you.' },
  blackout: { name: 'A match', text: 'It has been used, but only once.' },
  maintenance: { name: 'A crumb of polish', text: 'It comes from behind his left ear. Few people have ever been that close.' },
  endless: { name: 'A turnip seed', text: 'In four months it will be a turnip. After that it will be ours.' },
  roundabout: { name: 'A washer', text: 'It goes round and round and gets nowhere. We thought of you.' },
  drought: { name: 'A drop of water', text: 'Officially there is no water, so this is nothing. Please keep it wet.' },
  exchange: { name: 'A toothpick', text: 'It was imported. Do not tell the other toothpicks.' },
  parade: { name: 'A carpet thread', text: 'It came out of the red carpet. If the rest follows, we know where you live.' },
  birthday: { name: 'A cake crumb', text: 'We are told that the cake was excellent.' },
};
const THANKS = ['You are speechless, so we have written your speech for you.', 'We have already thanked ourselves on your behalf.', 'Please cry a little. A photographer is on the way.', 'The other conductors got less. There are no other conductors.'];
export const thanks = (day: number) => THANKS[day % THANKS.length]!;
