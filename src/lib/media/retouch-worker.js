import { heal, hide, refine, setBackdrop, toMatte, tune } from "./retouch";

/** The slow sums, away from the page, so that the page never freezes. */
const JOBS = {
  tune: ({ image, settings }) => tune(image, settings),
  heal: ({ image, mask }) => heal(image, mask),
  hide: ({ image, mask }) => hide(image, mask),
  backdrop: ({ image, matte, how }) => setBackdrop(image, matte, how),
  matte: ({ image, small, width, height }) => ({ data: refine(image, toMatte(small, width, height, image.width, image.height)) }),
};

self.onmessage = ({ data: { id, job, input } }) => {
  try {
    const result = JOBS[job](input);
    self.postMessage({ id, result }, [result.data.buffer]);
  } catch (error) {
    self.postMessage({ id, problem: String(error?.message ?? error) });
  }
};
