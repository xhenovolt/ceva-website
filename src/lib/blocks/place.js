/** Where words stand on a picture, in hundredths of the room there is. Phones can have their own place. No server code here. */
export const ALIGNS = { left: "Left", center: "Centre", right: "Right" };
export const MIN_WIDTH = 15;
const WIDE = 60;
const ON_PHONE = 94;

/** Starting points, which are also what the fixed choices look like. */
export const STARTS = {
  bottom: { x: 0, y: 100, width: WIDE, align: "left", phone: null },
  top: { x: 0, y: 0, width: WIDE, align: "left", phone: null },
  center: { x: 50, y: 50, width: WIDE, align: "center", phone: null },
};

/** On a phone the same place is used with nearly all the width, until staff choose another. */
export const onPhone = ({ x, y, phone }) => phone ?? { x, y, width: ON_PHONE };

const within = (n, low, high) => Math.round(Math.min(high, Math.max(low, n)) * 10) / 10;
/** Moves words by a number of hundredths, and never out of the picture. */
export const moved = (spot, dx, dy) => ({ ...spot, x: within(spot.x + dx, 0, 100), y: within(spot.y + dy, 0, 100) });

/** Class and style for the box that holds the words. Free room is shared out on both sides of them, so they always fit inside. */
export function placing(place) {
  const tracks = (prefix, { x, y, width }) => ({
    [`--${prefix}w`]: `${width}%`, [`--${prefix}x1`]: `${x}fr`, [`--${prefix}x2`]: `${within(100 - x, 0, 100)}fr`, [`--${prefix}y1`]: `${y}fr`, [`--${prefix}y2`]: `${within(100 - y, 0, 100)}fr`,
  });
  return { className: `b-place b-place-${place.align}`, style: { ...tracks("c", place), ...tracks("p", onPhone(place)) } };
}

/** The smallest size of a photo or video that is placed freely. */
export const MIN_FREE = 5;
export const FREE_START = { x: 50, y: 50, width: 30, phone: null };

/** Variables for something placed freely on a section. Phones use the same place until they have their own. */
export function placingFree(spot) {
  const tracks = (prefix, { x, y, width }) => ({
    [`--${prefix}w`]: `${width}%`, [`--${prefix}x1`]: `${x}fr`, [`--${prefix}x2`]: `${within(100 - x, 0, 100)}fr`, [`--${prefix}y1`]: `${y}fr`, [`--${prefix}y2`]: `${within(100 - y, 0, 100)}fr`,
  });
  return { className: "b-free-spot", style: { ...tracks("c", spot), ...tracks("p", spot.phone ?? spot) } };
}

/** A new width after pulling the corner by `dx`, with the top left corner staying where it is. `box` and `all` are measured before the pull. */
export function resized(spot, box, all, dx) {
  const width = within(((box.width + dx) / all.width) * 100, MIN_FREE, 100);
  const wide = (width / 100) * all.width, high = box.height * (wide / box.width);
  const part = (gone, room, old) => (room > 1 ? within((gone / room) * 100, 0, 100) : old);
  return { width, x: part(box.left - all.left, all.width - wide, spot.x), y: part(box.top - all.top, all.height - high, spot.y) };
}
