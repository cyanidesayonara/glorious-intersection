// What a perfect shift is worth. One for each shift, by the shift's id.
export interface Prize { name: string; text: string }
export const PRIZES: Record<string, Prize> = {
  first: { name: 'A paper clip', text: 'It has held important papers together. It is yours until they are needed again.' },
  rush: { name: 'A rubber band', text: 'It was stretched once, by a minister. Please do not stretch it further.' },
  silence: { name: 'A button', text: 'It belongs to a coat. The coat has been awarded to somebody else.' },
  press: { name: 'A pencil', text: 'Three centimeters of it. The journalist left it behind. It has one word left in it.' },
  crossing: { name: 'A bus ticket', text: 'It is valid on the first of May last year. You may go anywhere the bus went.' },
  fog: { name: 'A marble', text: 'It is made of clear glass, so that you will have seen something.' },
  gym: { name: 'A lump of sugar', text: 'For energy. Do not eat it. It will be counted.' },
  motorcade: { name: 'A pebble', text: 'The motorcade drove over it. It did not complain either.' },
  blackout: { name: 'A match', text: 'It was used on opening night, but only once.' },
  maintenance: { name: 'A crumb of polish', text: 'From behind his left ear. Few people have been so close.' },
  endless: { name: 'A turnip seed', text: 'In four months it will be a turnip. In five it will be ours.' },
  roundabout: { name: 'A washer', text: 'It is round, like progress, and there is nothing in the middle.' },
  drought: { name: 'A drop of water', text: 'Officially you have received nothing. Please keep it damp.' },
  exchange: { name: 'A toothpick', text: 'It is imported. Do not tell the other toothpicks.' },
  parade: { name: 'A carpet thread', text: 'It is red and four centimeters long. If the carpet unravels, we know where you live.' },
  birthday: { name: 'A cake crumb', text: 'We are told that the cake was excellent.' },
};
const THANKS = ['You are speechless. We have written your speech for you.', 'Your gratitude has been received in advance.', 'Please be moved. A photographer may come.', 'Other conductors received less. There are no other conductors.'];
export const thanks = (day: number) => THANKS[day % THANKS.length]!;
