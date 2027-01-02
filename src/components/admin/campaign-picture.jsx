"use client";

import { useState } from "react";
import { MediaField } from "./media-field";

/** The picture of a campaign, inside the form that saves it. */
export function CampaignPicture({ start }) {
  const [picture, setPicture] = useState(start);
  return (
    <div>
      <MediaField kind="image" label="Picture in the pop-up (optional)" value={picture} onChange={(next) => setPicture(next)} />
      <input type="hidden" name="picture" value={picture?.id ?? ""} />
    </div>
  );
}
