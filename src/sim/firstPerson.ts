/** First person in a vehicle (Z while driving). Written by the camera (fp-cockpit), read by the windscreen rain, the
 *  wipers and the cabin sound (fp-glass). */
export const firstPerson = {
  /** The camera is in the driver's seat now. */
  on: false,
  /** 0..1, eased toward `on` (for fades in and out). */
  k: 0,
};