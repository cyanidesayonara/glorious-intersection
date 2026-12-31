// Tomorrow's newspaper. The paper always prints the worst thing that happened, as good news.
import type { PhotoKind } from '../sim/shift';
import { NAMES } from './names';
export const STORIES: Record<PhotoKind, readonly [string, string]> = {
  vipcrash: ['Motorcade greets citizen at speed', `${NAMES.leader} was in the area and is in excellent shape. The shape is new.`], sting: ['Conductor performs spontaneous dance of loyalty', 'Witnesses, both of them, wept. A bee has been thanked for its service.'],
  whistle: ['Minute of silence found to contain whistle', 'The silence has been returned and a new one ordered.'], crash: ['Two citizens meet by chance', 'Their cars are now closer than ever. The road was not involved.'], caught: ['Conductor waves at statue. Statue remembers', 'The gesture has been sent away for interpretation.'],
  vipstop: [`${NAMES.short.replace(/^the /i, '')} pauses to admire road`, 'He had planned to stop there, beginning now.'], drop: ['Arm takes unauthorised holiday', 'The other arm has provided a full statement.'], empty: ['Traffic so smooth it cannot be seen', 'Foreign visitors were shown where it would have been.'], folded: ['Pedestrian reaches new depth', 'He is now two pedestrians, for statistical purposes.'], sneeze: ['Fresh air produced at main intersection', 'It was brief, and it came from the conductor. Citizens downwind have been thanked.'], none: ['Nothing happens, perfectly', `Experts agree it is the best nothing in the region. ${NAMES.neighbor} is said to be in pain.`],
};
