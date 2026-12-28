import { itemIcon } from "~/lib/item-icons";

/**
 * The picture of an item, next to its written name (hence the empty alt). Nothing when the item has
 * no picture yet: each caller keeps a layout that reads without it.
 */
export function ItemIcon({ name, size }: { name: string; size: number }) {
  const src = itemIcon(name);
  // the size is repeated in CSS: Tailwind's `img { height: auto }` would let a picture that is not
  // square grow past its slot
  return src && <img src={src} alt="" width={size} height={size} loading="lazy" style={{ width: size, height: size }} className="shrink-0 object-contain" />;
}
