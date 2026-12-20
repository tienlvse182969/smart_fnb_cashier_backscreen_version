import { Image } from 'expo-image';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { formatVnd } from '@/src/data/format';
import type {
  CartSnapshot,
  DisplayComboPart,
  DisplayLine,
  DisplayOption,
  DisplayTopping,
} from '@/src/display/types';
import { useScale } from '@/src/theme/use-scale';
import { fontFamily } from '@/src/theme/typography';
import { useBrand } from '@/src/branding/brand-context';
import { withAlpha } from '@/src/theme/brand';
import { useAppTheme } from '@/src/theme/use-theme';
import { Icon } from '../ui/icon';
import { Txt } from '../ui/txt';
import { BrandLogo } from './brand-logo';
import { PosterSlideshow } from './poster-slideshow';

type Bullet = { key: string; label: string; strong: boolean };

/**
 * Màu của một dòng món. Nền sáng (màn giỏ hàng) dùng màu theme; nền màu chủ đạo (cột phải màn QR) dùng màu chữ
 * trên nền chủ đạo cho chữ, viền, khung size — và đảo màu nhãn Combo / huy hiệu số lượng để vẫn nổi trên nền.
 */
type Ink = {
  text: string;
  border: string;
  divider: string;
  imageBg: string;
  imageIcon: string;
  accent: string;
  onAccent: string;
  ring: string;
};

function useInk(onBrandSurface: boolean): Ink {
  const theme = useAppTheme();
  const brand = useBrand();
  if (onBrandSurface) {
    const on = brand.primaryContrast;
    return {
      text: on,
      border: withAlpha(on, 0.6),
      divider: withAlpha(on, 0.25),
      imageBg: withAlpha(on, 0.15),
      imageIcon: withAlpha(on, 0.7),
      accent: on,
      onAccent: brand.primary,
      ring: brand.primary,
    };
  }
  return {
    text: theme.color_text_base,
    border: theme.border_color_base,
    divider: theme.border_color_thin,
    imageBg: theme.fill_body,
    imageIcon: theme.color_text_caption,
    accent: brand.primary,
    onAccent: brand.primaryContrast,
    ring: theme.fill_base,
  };
}

/**
 * Mỗi tuỳ chọn một dòng có chấm đầu dòng (kèm tên nhóm, vd. "Đường: Ít đường"), rồi tới topping
 * "Thêm Trân châu ×2" — giống giỏ hàng bên thu ngân. Size đã hiện thành khung cạnh tên món.
 * Tuỳ chọn khác mặc định và topping chữ đậm hơn, tuỳ chọn mặc định chữ mờ (mục 12.4).
 */
function OptionBullets({
  options,
  toppings,
  size,
  ink,
}: {
  options: DisplayOption[];
  toppings: DisplayTopping[];
  size: number;
  ink: Ink;
}) {
  const { t } = useTranslation();
  const bullets: Bullet[] = [
    ...options.map((o) => ({
      key: `o:${o.groupLabel}:${o.label}`,
      label: o.groupLabel ? `${o.groupLabel}: ${o.label}` : o.label,
      strong: !o.isDefault,
    })),
    ...toppings.map((tp) => ({
      key: `t:${tp.name}`,
      label: `${t('display.cart.extra', { name: tp.name })}${tp.qty > 1 ? ` ×${tp.qty}` : ''}`,
      strong: true,
    })),
  ];
  if (!bullets.length) return null;
  const lineHeight = Math.round(size * 1.45);
  return (
    <View>
      {bullets.map((b) => (
        // không lồng Text trong Text: global-font bọc style thành mảng, span lồng nhau trên web không nhận
        <View key={b.key} style={[styles.bulletRow, { gap: Math.round(size * 0.45) }]}>
          <Txt color={ink.text} muted style={{ fontSize: size, lineHeight }}>
            •
          </Txt>
          <Txt
            color={ink.text}
            muted={!b.strong}
            style={{
              flex: 1,
              fontSize: size,
              lineHeight,
              fontFamily: b.strong ? fontFamily.medium : fontFamily.regular,
            }}>
            {b.label}
          </Txt>
        </View>
      ))}
    </View>
  );
}

/** Khung size cạnh tên món, vd. [Kích cỡ M]. */
function SizeTag({ label, size, ink }: { label: string; size: number; ink: Ink }) {
  return (
    <View style={[styles.tag, { borderColor: ink.border, paddingHorizontal: Math.round(size * 0.65) }]}>
      <Txt color={ink.text} style={{ fontFamily: fontFamily.bold, fontSize: size, lineHeight: Math.round(size * 1.45) }}>
        {label}
      </Txt>
    </View>
  );
}

/** Ảnh món bo góc; chưa có ảnh (hoặc POS bản cũ không gửi) thì ô xám có biểu tượng. */
function ItemImage({ uri, size, ink }: { uri?: string; size: number; ink: Ink }) {
  const box = { width: size, height: size, borderRadius: Math.round(size * 0.18), backgroundColor: ink.imageBg };
  if (!uri) {
    return (
      <View style={[styles.imageEmpty, box]}>
        <Icon name="brand" size={Math.round(size * 0.42)} color={ink.imageIcon} />
      </View>
    );
  }
  return <Image source={{ uri }} contentFit="cover" transition={200} style={box} />;
}

/** Các món trong combo, mỗi món một dòng kèm ảnh, size và tuỳ chọn riêng; vạch dọc bên trái gom nhóm. */
function ComboParts({ parts, ink }: { parts: DisplayComboPart[]; ink: Ink }) {
  const { s } = useScale();
  return (
    <View
      style={{
        gap: s(10),
        marginTop: s(4),
        paddingLeft: s(14),
        borderLeftWidth: 2,
        borderLeftColor: ink.border,
      }}>
      {parts.map((p, i) => (
        <View key={`${i}:${p.name}`} style={[styles.part, { gap: s(12) }]}>
          <ItemImage uri={p.image} size={s(44)} ink={ink} />
          <View style={{ flex: 1, gap: s(2) }}>
            <View style={[styles.nameRow, { gap: s(8) }]}>
              <Txt
                color={ink.text}
                style={{ flexShrink: 1, fontFamily: fontFamily.bold, fontSize: s(17), lineHeight: s(24) }}
                numberOfLines={1}>
                {p.qty > 1 ? `${p.qty}× ` : ''}
                {p.name}
              </Txt>
              {p.sizeLabel ? <SizeTag label={p.sizeLabel} size={s(13)} ink={ink} /> : null}
            </View>
            <OptionBullets options={p.options} toppings={p.toppings} size={s(14)} ink={ink} />
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Một món trong giỏ, cùng bố cục với hộp giỏ hàng bên thu ngân: ảnh, tên + khung size, thành tiền bên
 * phải; combo liệt kê món con kèm ảnh; ghi chú; "2 × 35.000đ" khi nhiều hơn một phần. Số lượng còn hiện
 * thành huy hiệu ở góc ảnh để khách đứng xa vẫn thấy. Màn QR chuyển khoản dùng lại để khách xem lại đơn,
 * đặt trên nền màu chủ đạo (`onBrandSurface`) nên chữ cùng màu với chữ bên cột đó.
 */
export function LineRow({ line, onBrandSurface = false }: { line: DisplayLine; onBrandSurface?: boolean }) {
  const { t } = useTranslation();
  const { s } = useScale();
  const ink = useInk(onBrandSurface);
  const isCombo = !!line.comboParts?.length;
  return (
    <Animated.View entering={FadeInDown.duration(420)} layout={LinearTransition.duration(260)}>
      <View style={[styles.row, { borderBottomColor: ink.divider, paddingVertical: s(16), gap: s(16) }]}>
        <View>
          <ItemImage uri={line.image} size={s(64)} ink={ink} />
          {line.qty > 1 ? (
            <View
              style={[
                styles.qtyBadge,
                {
                  top: -s(8),
                  right: -s(8),
                  minWidth: s(28),
                  height: s(28),
                  borderRadius: s(14),
                  paddingHorizontal: s(6),
                  backgroundColor: ink.accent,
                  borderColor: ink.ring,
                },
              ]}>
              <Txt color={ink.onAccent} style={{ fontFamily: fontFamily.black, fontSize: s(14), lineHeight: s(18) }}>
                {line.qty}
              </Txt>
            </View>
          ) : null}
        </View>
        <View style={{ flex: 1, gap: s(4) }}>
          <View style={[styles.titleRow, { gap: s(12) }]}>
            <View style={[styles.nameRow, { flexShrink: 1, gap: s(10) }]}>
              <Txt
                color={ink.text}
                style={{ flexShrink: 1, fontFamily: fontFamily.bold, fontSize: s(22), lineHeight: s(28) }}
                numberOfLines={2}>
                {line.name}
              </Txt>
              {isCombo ? (
                <View style={[styles.tag, { backgroundColor: ink.accent, borderColor: ink.accent, paddingHorizontal: s(10) }]}>
                  <Txt color={ink.onAccent} style={{ fontFamily: fontFamily.bold, fontSize: s(13), lineHeight: s(20) }}>
                    {t('display.cart.combo')}
                  </Txt>
                </View>
              ) : null}
              {!isCombo && line.sizeLabel ? <SizeTag label={line.sizeLabel} size={s(15)} ink={ink} /> : null}
            </View>
            <Txt color={ink.text} style={{ fontFamily: fontFamily.bold, fontSize: s(22), lineHeight: s(28) }}>
              {formatVnd(line.qty * line.unitPrice)}
            </Txt>
          </View>
          {isCombo ? (
            <ComboParts parts={line.comboParts!} ink={ink} />
          ) : (
            <OptionBullets options={line.options} toppings={line.toppings} size={s(15)} ink={ink} />
          )}
          {line.note ? (
            <Txt color={ink.text} muted style={{ fontSize: s(15), lineHeight: s(22), fontStyle: 'italic' }}>
              {t('display.cart.note', { note: line.note })}
            </Txt>
          ) : null}
          {line.qty > 1 ? (
            <Txt color={ink.text} muted style={{ fontSize: s(14), lineHeight: s(20) }}>
              {line.qty} × {formatVnd(line.unitPrice)}
            </Txt>
          ) : null}
        </View>
      </View>
    </Animated.View>
  );
}

/**
 * Giỏ hàng thời gian thực (CS-01): hiện món thu ngân đã thêm vào đơn trước khi thanh toán.
 * Trái = áp phích xoay vòng; phải = danh sách món + tổng tiền. Màn hình dọc: áp phích ở trên, giỏ hàng ở dưới.
 */
export function CartScreen({ cart }: { cart: CartSnapshot }) {
  const theme = useAppTheme();
  const { t } = useTranslation();
  const { s, portrait } = useScale();
  const brand = useBrand();
  const onBrand = brand.primaryContrast;
  const scroll = useRef<ScrollView>(null);
  const cups = cart.lines.reduce((sum, l) => sum + l.qty, 0);

  // thêm món mới thì cuộn xuống để khách luôn thấy dòng vừa thêm
  useEffect(() => {
    const id = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 120);
    return () => clearTimeout(id);
  }, [cart.version]);

  return (
    <View style={[styles.root, portrait && styles.column, { backgroundColor: theme.fill_base }]}>
      <View style={portrait ? styles.posterTop : styles.left}>
        <PosterSlideshow />
      </View>

      <View style={[portrait ? styles.flex : { width: '44%' }, { backgroundColor: theme.fill_base }]}>
        <View
          style={[
            styles.header,
            { paddingHorizontal: s(32), paddingVertical: s(24), borderBottomColor: theme.border_color_base },
          ]}>
          <Icon name="cart" size={s(30)} />
          <Txt style={{ flex: 1, fontFamily: fontFamily.black, fontSize: s(32), lineHeight: s(40) }}>
            {t('display.cart.title')}
          </Txt>
          <BrandLogo surface="light" width={s(96)} height={s(38)} />
        </View>

        <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: s(32), paddingBottom: s(24) }}>
          {cart.lines.map((line) => (
            <LineRow key={line.id} line={line} />
          ))}
        </ScrollView>

        {/* khối tổng gọn (~2/5 chiều cao cũ) để danh sách món có thêm chỗ: nhãn + số món bên trái, tổng tiền bên phải */}
        <View style={{ paddingHorizontal: s(32), paddingVertical: s(14), gap: s(10), backgroundColor: brand.primary }}>
          <View style={[styles.totalRow, { gap: s(16) }]}>
            <View style={{ gap: s(2) }}>
              <Txt color={onBrand} style={{ fontFamily: fontFamily.bold, fontSize: s(16), lineHeight: s(22) }}>
                {t('display.cart.total')}
              </Txt>
              <Txt color={onBrand} muted style={{ fontSize: s(14), lineHeight: s(20) }}>
                {t('display.cart.count', { lines: cart.lines.length, cups })}
              </Txt>
            </View>
            <Txt
              color={onBrand}
              adjustsFontSizeToFit
              numberOfLines={1}
              style={{ flexShrink: 1, textAlign: 'right', fontFamily: fontFamily.black, fontSize: s(40), lineHeight: s(46) }}>
              {formatVnd(cart.total)}
            </Txt>
          </View>
          <View style={[styles.hint, { gap: s(8), paddingTop: s(10), borderTopColor: withAlpha(brand.primaryContrast, 0.25) }]}>
            <Icon name="hourglass" size={s(16)} color={onBrand} />
            <Txt color={onBrand} muted numberOfLines={2} style={{ flex: 1, fontSize: s(13), lineHeight: s(18) }}>
              {t('display.cart.hint')}
            </Txt>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row' },
  column: { flexDirection: 'column' },
  left: { flex: 1 },
  // màn dọc: áp phích chiếm ~2/5 phía trên, phần còn lại cho danh sách món
  posterTop: { height: '40%' },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 16, borderBottomWidth: 2 },
  row: { flexDirection: 'row', alignItems: 'flex-start', borderBottomWidth: 1 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between' },
  nameRow: { flexDirection: 'row', alignItems: 'center' },
  tag: { borderWidth: 1.5, borderRadius: 6 },
  imageEmpty: { alignItems: 'center', justifyContent: 'center' },
  qtyBadge: { position: 'absolute', alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  part: { flexDirection: 'row', alignItems: 'flex-start' },
  bulletRow: { flexDirection: 'row' },
  totalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
  },
});
