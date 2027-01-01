import { videoSource } from "@/lib/media/address";
import { Film } from "./film";
import { framing } from "@/lib/media/frame";
import { mediaUrl, RATIOS } from "@/lib/media/rules";
import { FramedPicture } from "./parts";
import { VideoPlayer } from "./video-player";

/** Whether there is anything to show. A video that is not public any more has already been taken out. */
export const hasVisual = ({ picture, video, videoUrl }) => Boolean(picture || video || videoSource(videoUrl));

/** Class and strength of the shade between a picture and the words on it. */
export const shadeOf = ({ shadeOn, shade }) => ({ className: ` b-shade-${shadeOn}`, style: { "--shade": `${shade}%` } });

/**
 * The picture or video of a block. A library video comes first, then an address elsewhere, then the
 * picture, which is also what a video shows before it plays. YouTube videos start by themselves unless `silent` is false. The rest is passed on to `Picture`.
 */
export function Visual({ of: { picture, video, videoUrl, frame }, title, silent, ...rest }) {
  const around = (media) => framing(frame, media, RATIOS[rest.ratio] ?? 4 / 3);
  if (video) return <Film src={mediaUrl(video.id, { v: video.v })} label={video.alt || title} poster={picture ? mediaUrl(picture.id, { w: 1280, ratio: rest.ratio, v: picture.v }) : undefined} silent={Boolean(silent)} {...around(video)} />;
  const source = videoSource(videoUrl);
  const poster = picture ? mediaUrl(picture.id, { w: 1280, ratio: rest.ratio, v: picture.v }) : undefined;
  if (source?.file) return <Film src={source.file} label={title} poster={poster} silent={Boolean(silent)} {...around(null)} />;
  if (source) return <VideoPlayer src={source.embed} url={videoUrl} title={title} cover={source.cover} priority={rest.priority} sizes={rest.sizes} style={around(null).style} auto={source.from === "YouTube" && silent !== false}>{picture && <FramedPicture {...rest} frame={frame} media={picture} decorative />}</VideoPlayer>;
  return <FramedPicture {...rest} frame={frame} media={picture} />;
}
