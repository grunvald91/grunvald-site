// Coordinates of a two-finger gesture measured on the canvas, not the page.
export function twoFingerDelta(before,after,other) {
  const d0=Math.hypot(before[0]-other[0],before[1]-other[1]);
  const d1=Math.hypot(after[0]-other[0],after[1]-other[1]);
  return {
    x:(after[0]-before[0])*.5,
    y:(after[1]-before[1])*.5,
    scale:d0>=8&&d1>=8?d0/d1:1
  };
}
