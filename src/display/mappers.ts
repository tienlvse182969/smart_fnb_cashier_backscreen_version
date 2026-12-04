import type {
  DisplayComboComponentDetail,
  DisplayDetailOption,
  DisplayDetailTopping,
  DisplaySnapshot,
} from '@/src/services/display-api';
import { absoluteUrl } from './posters';
import type { CartSnapshot, DisplayComboPart, DisplayLine, DisplayOption, DisplayTopping } from './types';

const toOptions = (options: DisplayDetailOption[] = []): DisplayOption[] =>
  options.map((o) => ({ groupLabel: o.group ?? '', label: o.label, isDefault: o.isDefault }));

/** Size kèm tên nhóm trong khung, vd. "Kích cỡ M" — chỉ "M" thì khách khó hiểu. POS bản cũ không gửi tên nhóm. */
const sizeText = (size?: string, group?: string) => (size && group ? `${group} ${size}` : size);

const toToppings = (toppings: DisplayDetailTopping[] = []): DisplayTopping[] =>
  toppings.map((t) => ({ name: t.name, qty: t.quantity }));

/** Ảnh món POS gửi dạng `/uploads/...` → URL đầy đủ theo máy chủ màn hình này đang dùng. */
const toImage = (image?: string) => (image ? absoluteUrl(image) : undefined);

/**
 * Món con trong combo: cùng món + cùng size + cùng tuỳ chọn + cùng topping thì gộp một dòng "2× …"
 * (POS gửi từng thành phần của combo riêng, kể cả khi khách chọn trùng) — giống giỏ hàng bên thu ngân.
 */
function toComboParts(components: DisplayComboComponentDetail[]): DisplayComboPart[] {
  const parts = new Map<string, DisplayComboPart>();
  for (const c of components) {
    const part: DisplayComboPart = {
      name: c.name,
      qty: c.quantity,
      sizeLabel: sizeText(c.size, c.sizeGroup),
      image: toImage(c.image),
      options: toOptions(c.options),
      toppings: toToppings(c.toppings),
    };
    const key = JSON.stringify([part.name, part.sizeLabel, part.options, part.toppings]);
    const found = parts.get(key);
    if (found) found.qty += part.qty;
    else parts.set(key, part);
  }
  return [...parts.values()];
}

/**
 * POS mới gửi kèm `detail` (size, topping, món trong combo). POS bản cũ chỉ gửi tuỳ chọn dạng chữ
 * (không có nhóm, không biết mặc định hay không) nên hiện tất cả như nhau.
 */
export function toDisplayLine(item: DisplaySnapshot['items'][number]): DisplayLine {
  const base = {
    id: item.key,
    name: item.name,
    qty: item.quantity,
    unitPrice: item.unitPrice,
    note: item.note,
    image: toImage(item.image),
  };
  const detail = item.detail;
  if (!detail) {
    return {
      ...base,
      options: item.options.map((label) => ({ groupLabel: '', label, isDefault: true })),
      toppings: [],
    };
  }
  if (detail.components?.length) {
    return { ...base, options: [], toppings: [], comboParts: toComboParts(detail.components) };
  }
  return {
    ...base,
    sizeLabel: sizeText(detail.size, detail.sizeGroup),
    options: toOptions(detail.options),
    toppings: toToppings(detail.toppings),
  };
}

export function toCart(snapshot: DisplaySnapshot, version: number): CartSnapshot {
  return { version, lines: snapshot.items.map(toDisplayLine), total: snapshot.totalAmount };
}
