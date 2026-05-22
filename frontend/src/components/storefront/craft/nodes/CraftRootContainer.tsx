import { useNode } from "@craftjs/core";
import type { ReactNode } from "react";

interface Props {
  children?: ReactNode;
}

export function CraftRootContainer({ children }: Props) {
  const {
    connectors: { connect },
  } = useNode();

  return (
    <div ref={(el) => { if (el) connect(el); }} className="min-h-full">
      {children}
    </div>
  );
}

CraftRootContainer.craft = {
  displayName: "Storefront",
  rules: { canMoveIn: () => true },
};
