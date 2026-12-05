/** First person in a vehicle (Z while driving). Written by the camera (fp-cockpit), read by the windscreen rain, the
 *  wipers and the cabin sound (fp-glass). */
export const firstPerson = {
  /** The camera is in the driver's seat now. */
  on: false,
  /** 0..1, eased toward `on` (for fades in and out). */
  k: 0,
  /** The helmet view on a motorbike is the camera now (cockpit.ts); the rider (vrsa/rider.js) then sits `back` metres
   *  further back on the seat and up straighter (his torso at most `sit` degrees forward of upright), so the eyes are
   *  behind the bars. */
  helmet: false,
  back: 0.3,
  sit: 10,
};