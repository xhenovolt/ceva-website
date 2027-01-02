import { initialValues, look } from "@/lib/blocks/fields";
import { Campaign } from "./campaign";
import { Donate } from "./donate";
import { Entries } from "./entries";
import { Form } from "./form";
import { Buttons, Free, PictureOnly, Table, Tabs } from "./extras";
import { Hero, Slides } from "./hero";
import { Columns, Divider, Video } from "./layout";
import { Cards, Downloads, Gallery, Numbers, Questions, Testimonials, Timeline } from "./lists";
import { Map } from "./map";
import { Share } from "./share";
import { Shared } from "./shared";
import { CallToAction, ImageText, Quote, RichText } from "./words";

/** Groups in the editor's list of blocks. */
export const CATEGORIES = { main: "Words and pictures", lists: "Lists", media: "Media", layout: "Layout" };

/**
 * Every block staff can use. The key is stored in page data, so never rename one.
 * To add a block, see docs/ADDING_A_BLOCK.md.
 */
export const BLOCKS = Object.fromEntries(
  Object.entries({
    Hero, Slides, RichText, ImageText, Quote, CallToAction, Donate, Campaign, Share, Form,
    Cards, Entries, Testimonials, Numbers, Timeline, Questions, Tabs, Table,
    PictureOnly, Gallery, Video, Map, Downloads,
    Free, Columns, Buttons, Divider, Shared,
  }).map(([type, block]) => {
    const fields = { ...block.fields, look: block.look ?? look };
    return [type, { ...block, fields, initial: initialValues(fields) }];
  }),
);
