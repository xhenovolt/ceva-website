import { choice, longText, spotOnMap, text, toggle } from "@/lib/blocks/fields";
import { mapEmbed, mapLink } from "@/lib/blocks/map";
import { Icon } from "./icons";
import { Hint, Title } from "./parts";

export const Map = {
  label: "Google map",
  category: "media",
  fields: {
    heading: text("Heading"),
    spot: spotOnMap("Place", { required: true }),
    words: longText("Words beside the map, such as how to find it", { max: 600 }),
    height: choice("Height", { normal: "Normal", low: "Low", high: "High" }),
    button: toggle("Button that opens Google Maps", { initial: true }),
  },
  render: ({ heading, spot, words, height, button, puck }) => {
    if (!spot) return <Hint puck={puck}>Choose a place for the map</Hint>;
    return (
      <div className="b-map-wrap">
        {heading && <Title>{heading}</Title>}
        <div className={`b-map b-map-${height}`} data-words={words || button ? "yes" : undefined}>
          <iframe src={mapEmbed(spot)} title={`Google map: ${spot.name || "our place"}`} loading="lazy" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen />
          {(words || button) && (
            <div>
              {spot.name && <p className="b-map-name"><Icon name="place" />{spot.name}</p>}
              {words && <p className="b-map-words">{words}</p>}
              {button && <p><a className="b-button b-button-main" href={mapLink(spot)}>Open in Google Maps</a></p>}
            </div>
          )}
        </div>
      </div>
    );
  },
};
