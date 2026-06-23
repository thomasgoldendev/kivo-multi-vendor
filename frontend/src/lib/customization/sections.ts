import type { Section, SectionType, StoreCustomization } from "./types";

/**
 * Find the first section of a given type in a customization. Section types are
 * a closed union, so the result is narrowed to the matching section variant.
 */
export function findSection<T extends SectionType>(
  c: StoreCustomization | null | undefined,
  type: T,
): Extract<Section, { type: T }> | undefined {
  return c?.sections.find(
    (s): s is Extract<Section, { type: T }> => s.type === type,
  );
}
