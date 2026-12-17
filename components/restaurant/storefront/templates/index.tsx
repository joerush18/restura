import type { TemplateId } from "@restura/lib/storefront/templates";
import type { HomeData } from "./types";
import BistroHome from "./bistro/Home";
import CornerHome from "./corner/Home";
import MaisonHome from "./maison/Home";
import StreetHome from "./street/Home";
import StudioHome from "./studio/Home";
import GazetteHome from "./gazette/Home";
import OrchardHome from "./orchard/Home";
import BakehouseHome from "./bakehouse/Home";
import PopHome from "./pop/Home";
import TicketHome from "./ticket/Home";

type Home = (p: { data: HomeData }) => JSX.Element;

/** Each template's home page. Inner pages (order, reserve, track, review, club) are shared. */
export const HOMES: Record<TemplateId, Home> = {
  bistro: BistroHome,
  corner: CornerHome,
  maison: MaisonHome,
  street: StreetHome,
  studio: StudioHome,
  gazette: GazetteHome,
  orchard: OrchardHome,
  bakehouse: BakehouseHome,
  pop: PopHome,
  ticket: TicketHome,
};
