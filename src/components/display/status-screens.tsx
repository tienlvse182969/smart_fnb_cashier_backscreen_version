import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { formatVnd } from '@/src/data/format';
import { useDisplay } from '@/src/display/display-store';
import { announcePaid } from '@/src/display/announcer';
import type { PaidInfo } from '@/src/display/types';
import { useScale } from '@/src/theme/use-scale';
import { fontFamily } from '@/src/theme/typography';
import { useBrand } from '@/src/branding/brand-context';
import { useAppTheme } from '@/src/theme/use-theme';
import { Icon } from '../ui/icon';
import { Txt } from '../ui/txt';
import { AnimatedCheck } from './animated-check';
import { BrandLogo } from './brand-logo';

const PAID_HOLD_MS = 8000;

/** QR hết hạn: khách chờ thu ngân tạo mã mới, màn hình phía khách không thao tác được. */
export function ExpiredScreen() {
  const theme = useAppTheme();
  const brand = useBrand();
  const { t } = useTranslation();
  const { s } = useScale();
  return (
    <View style={[styles.center, { backgroundColor: theme.fill_body, gap: s(20) }]}>
      {brand.custom ? <BrandLogo surface="light" width={s(150)} height={s(60)} /> : null}
      <View style={[styles.ring, { width: s(120), height: s(120), borderColor: theme.border_color_base }]}>
        <Icon name="hourglass" size={s(56)} />
      </View>
      <Txt style={{ fontFamily: fontFamily.black, fontSize: s(54), lineHeight: s(64) }}>
        {t('display.expired.title')}
      </Txt>
      <Txt muted style={{ fontSize: s(22), lineHeight: s(30) }}>
        {t('display.expired.hint')}
      </Txt>
    </View>
  );
}

/** Thanh toán thành công; tự về màn hình chờ sau vài giây (đặc tả 4.6). */
export function PaidScreen({ paid }: { paid: PaidInfo }) {
  const { t } = useTranslation();
  const { s } = useScale();
  const { dispatch } = useDisplay();

  useEffect(() => {
    const id = setTimeout(() => dispatch({ type: 'paid:dismiss' }), PAID_HOLD_MS);
    return () => clearTimeout(id);
  }, [paid.orderCode, dispatch]);

  // đọc to "Thanh toán thành công, 35 nghìn đồng" — mỗi đơn một lần
  useEffect(() => {
    void announcePaid({ orderCode: paid.orderCode, amount: paid.amount, paymentMethod: paid.paymentMethod });
  }, [paid.orderCode, paid.amount, paid.paymentMethod]);

  const brand = useBrand();
  const fg = brand.primaryContrast;
  return (
    <View style={[styles.center, { backgroundColor: brand.primary, gap: s(14) }]}>
      {brand.custom ? (
        // logo nằm góc trên-phải, không chen vào khối thông báo ở giữa
        <View style={[styles.cornerLogo, { top: s(24), right: s(32) }]}>
          <BrandLogo surface="brand" width={s(150)} height={s(60)} />
        </View>
      ) : null}
      {/* key theo đơn: hai đơn thanh toán liền nhau vẫn chạy lại hiệu ứng */}
      <AnimatedCheck key={paid.orderCode ?? paid.amount} size={s(96)} color={fg} />
      <Txt color={fg} style={{ fontFamily: fontFamily.black, fontSize: s(52), lineHeight: s(62) }}>
        {t('display.paid.title')}
      </Txt>
      <Txt color={fg} style={{ fontFamily: fontFamily.bold, fontSize: s(44), lineHeight: s(54), marginTop: s(12) }}>
        {formatVnd(paid.amount)}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  ring: { borderWidth: 3, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  cornerLogo: { position: 'absolute' },
});
