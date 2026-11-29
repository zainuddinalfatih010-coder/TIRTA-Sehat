import {
  ArrowLineDown,
  BoundingBox,
  DotsNine,
  DropHalfBottom,
  FlowerLotus,
  FunnelSimple,
  GridFour,
  House,
  Mountains,
  Plant,
} from "@phosphor-icons/react";
import type { Surface } from "../../domain/model";
import type { ComponentVariant } from "../../domain/intervention-contract";

export function TirtaMark({ size = 26 }: { size?: number }) {
  return (
    <img
      src="/tirta-logo.png"
      alt=""
      width={size}
      height={size}
      className="tm-brand-img"
      loading="eager"
      decoding="sync"
    />
  );
}

export function SurfaceIcon({ surface, size = 20 }: { surface: Surface | null; size?: number }) {
  switch (surface) {
    case "roof":
      return <House size={size} weight="duotone" aria-hidden="true" />;
    case "paved":
      return <GridFour size={size} weight="duotone" aria-hidden="true" />;
    case "porous":
      return <DotsNine size={size} weight="duotone" aria-hidden="true" />;
    case "soil":
      return <Mountains size={size} weight="duotone" aria-hidden="true" />;
    case "vegetation":
      return <Plant size={size} weight="duotone" aria-hidden="true" />;
    default:
      return <BoundingBox size={size} weight="duotone" aria-hidden="true" />;
  }
}

export function SolutionIcon({
  family,
  biopori = false,
  size = 20,
}: {
  family: ComponentVariant["family"];
  biopori?: boolean;
  size?: number;
}) {
  if (family === "storage") {
    return <DropHalfBottom size={size} weight="duotone" aria-hidden="true" />;
  }
  if (family === "rain-garden") {
    return <FlowerLotus size={size} weight="duotone" aria-hidden="true" />;
  }
  if (biopori) {
    return <FunnelSimple size={size} weight="duotone" aria-hidden="true" />;
  }
  return <ArrowLineDown size={size} weight="duotone" aria-hidden="true" />;
}
