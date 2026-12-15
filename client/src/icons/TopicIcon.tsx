import {
  BookOpen,
  Brain,
  Code2,
  Database,
  Palette,
  Server,
  Shield,
  type LucideIcon,
} from "lucide-react";
import {
  ICON_REGISTRY,
  resolveFallbackInk,
  resolveIconColor,
  resolveIconSlugFromText,
  resolveMonogramStyle,
  type IconEntry,
  type IconVariant,
  type TopicCategory,
} from "./iconRegistry";

const CATEGORY_ICON_MAP: Readonly<Record<string, LucideIcon>> = {
  // Canonical shared/topic categories
  language: Code2,
  framework: Code2,
  data: Database,
  ml: Brain,
  design: Palette,
  devops: Server,
  security: Shield,
  concept: BookOpen,

  // Direct Lucide category names
  code: Code2,
  database: Database,
  brain: Brain,
  palette: Palette,
  server: Server,
  shield: Shield,
  book: BookOpen,
};

export interface TopicIconProps {
  /** Curated Simple Icons slug (e.g. "react", "python", "kubernetes"). */
  slug?: string | null;
  /** Path or module title used for keyword matching, accessible labels, and monogram fallback. */
  title?: string | null;
  /** Fallback category mapping to a curated Lucide icon before monogram fallback. */
  category?: TopicCategory | string | null;
  /** Width and height in pixels (default 20). */
  size?: number;
  /** Brand tint ("color"), monochrome dark ("mono"), or light ink for dark backgrounds ("onDark"). */
  variant?: IconVariant;
  /** Hex background behind the icon for WCAG 3.0:1 contrast checks (defaults to #FFFFFF). */
  surfaceHex?: string;
  /** When true (default unless `standalone` or `label` is provided), sets `aria-hidden="true"`. */
  decorative?: boolean;
  /** Convenience shorthand for `decorative={false}`. */
  standalone?: boolean;
  /** Explicit accessible label when rendering standalone. */
  label?: string;
  className?: string;
}

function lookupCategoryIcon(category?: string | null): LucideIcon | null {
  if (!category) return null;
  const normalized = category.trim().toLowerCase();
  if (!normalized) return null;
  return CATEGORY_ICON_MAP[normalized] ?? null;
}

function lookupRegistryOrKeyword(
  slug?: string | null,
  title?: string | null,
): { entry: IconEntry; source: "registry" | "keyword" } | null {
  const cleanSlug = slug?.trim().toLowerCase() ?? "";
  if (cleanSlug && Object.prototype.hasOwnProperty.call(ICON_REGISTRY, cleanSlug)) {
    return { entry: ICON_REGISTRY[cleanSlug], source: "registry" };
  }

  const fromSlugAlias = cleanSlug ? resolveIconSlugFromText(cleanSlug) : null;
  if (fromSlugAlias && ICON_REGISTRY[fromSlugAlias]) {
    return { entry: ICON_REGISTRY[fromSlugAlias], source: "keyword" };
  }

  const fromTitle = resolveIconSlugFromText(title);
  if (fromTitle && ICON_REGISTRY[fromTitle]) {
    return { entry: ICON_REGISTRY[fromTitle], source: "keyword" };
  }

  return null;
}

/**
 * Renders a crisp inline technology logo, category icon, or hashed monogram badge
 * with automatic WCAG contrast adaptation and zero runtime CDN requests.
 */
export function TopicIcon({
  slug,
  title,
  category,
  size = 20,
  variant = "color",
  surfaceHex,
  decorative,
  standalone = false,
  label,
  className,
}: TopicIconProps) {
  const isDecorative = decorative !== undefined ? decorative : !(standalone || Boolean(label));
  const resolved = lookupRegistryOrKeyword(slug, title);

  if (resolved) {
    const { entry, source } = resolved;
    const { effectiveVariant, fill } = resolveIconColor({
      brandHex: entry.hex,
      variant,
      surfaceHex,
    });
    const accessibleLabel = label?.trim() || title?.trim() || entry.title;

    return (
      <svg
        viewBox="0 0 24 24"
        width={size}
        height={size}
        fill={fill}
        xmlns="http://www.w3.org/2000/svg"
        className={className ? `shrink-0 ${className}` : "shrink-0"}
        data-icon-source={source}
        data-icon-slug={entry.slug}
        data-icon-variant={effectiveVariant}
        aria-hidden={isDecorative ? true : undefined}
        role={isDecorative ? undefined : "img"}
        aria-label={isDecorative ? undefined : accessibleLabel}
      >
        {!isDecorative && <title>{accessibleLabel}</title>}
        <path d={entry.svgPath} />
      </svg>
    );
  }

  const CategoryIcon = lookupCategoryIcon(category);
  if (CategoryIcon) {
    const { effectiveVariant, fill } = resolveFallbackInk(variant, surfaceHex);
    const accessibleLabel = label?.trim() || title?.trim() || `${category ?? "Topic"} icon`;

    return (
      <CategoryIcon
        size={size}
        strokeWidth={1.85}
        color={fill}
        className={className ? `shrink-0 ${className}` : "shrink-0"}
        data-icon-source="category"
        data-icon-category={category?.trim().toLowerCase()}
        data-icon-variant={effectiveVariant}
        aria-hidden={isDecorative ? true : undefined}
        role={isDecorative ? undefined : "img"}
        aria-label={isDecorative ? undefined : accessibleLabel}
      />
    );
  }

  const fallbackText = title?.trim() || slug?.trim() || "Module";
  const monogram = resolveMonogramStyle(fallbackText, variant, surfaceHex);
  const accessibleLabel = label?.trim() || title?.trim() || fallbackText;
  const fontSize = Math.max(9, Math.round(size * (monogram.initials.length > 1 ? 0.44 : 0.5)));

  return (
    <span
      className={
        className
          ? `inline-flex shrink-0 items-center justify-center rounded-md font-semibold tracking-tight select-none leading-none ${className}`
          : "inline-flex shrink-0 items-center justify-center rounded-md font-semibold tracking-tight select-none leading-none"
      }
      style={{
        width: size,
        height: size,
        backgroundColor: monogram.backgroundColor,
        color: monogram.color,
        fontSize,
      }}
      data-icon-source="monogram"
      data-icon-variant={monogram.effectiveVariant}
      aria-hidden={isDecorative ? true : undefined}
      role={isDecorative ? undefined : "img"}
      aria-label={isDecorative ? undefined : accessibleLabel}
      title={isDecorative ? undefined : accessibleLabel}
    >
      {monogram.initials}
    </span>
  );
}
