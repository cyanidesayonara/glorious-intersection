// Tomorrow's newspaper. The paper always prints the worst thing that happened, as good news.
import type { PhotoKind } from '../sim/shift';
import { NAMES } from './names';

type Story = readonly [headline: string, text: string];
/** More than one for each, so that the same accident on another day is fresh news. */
export const STORIES: Record<PhotoKind, readonly Story[]> = {
  vipcrash: [
    ['State car wins crash', 'The other car has apologized. It is being kept in for questioning.'],
    ['General gets out to meet the people', 'He used the windshield. Doctors say that he is still in charge.'],
  ],
  sting: [
    ['Bee gives its life for the nation', 'It will lie in state until Friday. The swelling should be gone by then.'],
    ['Conductor invents new dance', 'It lasts one second and it is mostly shouting. Lessons start on Monday.'],
  ],
  whistle: [
    ['Fifty-nine seconds of silence a great success', 'The sixtieth was a whistle. It is helping us with our inquiries.'],
    ['Silence interrupted by more silence', 'There was a whistle in between. You did not hear it, and neither did we.'],
  ],
  crash: [
    ['Two cars now one car', 'Traffic is down by half. The Ministry takes the credit.'],
    ['Drivers exchange names, addresses and doors', 'Both of them called the meeting sudden.'],
  ],
  caught: [
    ['Conductor waves at statue', 'The statue did not wave back. It has started a file.'],
    ['Conductor caught hitting own face', 'The face belongs to the state. Charges may follow.'],
  ],
  vipstop: [
    [`${NAMES.short.replace(/^the /i, '')} stops in road. Road honored`, 'He says that he meant to. Everybody now remembers him saying so yesterday.'],
    ['Motorcade tries standing still', 'It went so well that nobody dared to move it.'],
  ],
  drop: [
    ['Conductor’s arm takes the day off', 'The other arm has told us everything.'],
    ['Gravity blamed for poor salute', 'It has been working in this country for years without a permit.'],
  ],
  empty: [
    ['Journalist asks where the cars are', 'We asked where the journalist’s papers are. It was a good interview.'],
    ['Streets so clean they have no cars on them', 'The foreign journalist took a photograph. We took the camera.'],
  ],
  folded: [
    ['Pedestrian now easier to file', 'He is in a folder, and he is said to be settling in.'],
    ['Pedestrian takes up less room', 'The Ministry thanks him, and will have him ironed.'],
  ],
  sneeze: [
    ['High winds at main intersection', 'They came from the conductor. The statue has been wiped.'],
    ['Conductor says “Achoo”', 'Our experts are trying to find out what was meant by it.'],
  ],
  none: [
    ['Nothing happens', 'It was over by noon. There will be more tomorrow.'],
    ['Cars go past', 'Full report on pages 10 to 16.'],
    ['Everything fine, says everybody', 'We asked twice, and wrote down the names.'],
    ['Conductor stands there all day', 'When we asked why, the conductor looked straight ahead. That was the correct answer.'],
  ],
};
export const story = (kind: PhotoKind, day: number): Story => STORIES[kind][day % STORIES[kind].length]!;

/** What it says at the top of the page, by the shift's id. */
export const WEATHER: Record<string, string> = {
  first: 'as ordered', rush: 'clear, apart from the cars', silence: 'quiet', press: 'sunny for visitors', crossing: 'windy. Hold on to your pedestrian', fog: 'excellent, from what we can see', gym: 'warm, with stretching', motorcade: 'waiting until he has passed',
  blackout: 'hard to say in the dark', maintenance: 'not a cloud in the sky, or a head', endless: 'heavy, mostly turnip', roundabout: 'the same again', drought: 'dry. Bring an umbrella', exchange: `better in ${NAMES.neighbor}`, parade: 'cheering from the west', birthday: 'sunny, or else',
};
