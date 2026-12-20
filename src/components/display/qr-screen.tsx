import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import QRCode from 'react-native-qrcode-svg';
import { ScrollView, StyleSheet, View } from 'react-native';

import { formatVnd } from '@/src/data/format';
import { useNow } from '@/src/data/use-now';
import { useDisplay } from '@/src/display/display-store';
import type { CartSnapshot, QrPayment } from '@/src/display/types';
import { useScale } from '@/src/theme/use-scale';
import { fontFamily } from '@/src/theme/typography';
import { useBrand } from '@/src/branding/brand-context';
import { withAlpha } from '@/src/theme/brand';
import { useAppTheme } from '@/src/theme/use-theme';
import { Icon } from '../ui/icon';
import { Txt } from '../ui/txt';
import { BrandLogo } from './brand-logo';
import { LineRow } from './cart-screen';

const mmss = (ms: number) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
};

const WARN_MS = 30_000;

/**
 * Hiện QR thanh toán (CS-03). Đếm ngược theo mốc hết hạn TUYỆT ĐỐI + đồng hồ máy (mục 11.11);
 * bản có backend cộng thêm độ lệch giờ với server. QR tự vẽ từ chuỗi PayOS, không tải ảnh.
 * Không dùng màu để mã hoá trạng thái — sắp hết hạn thì đảo nền đen/chữ trắng và đổi chữ.
 *
 * Trái: logo quán → "Quét mã để thanh toán" → QR → thời gian mã hết hạn. Phải (nền màu chủ đạo): danh sách món
 * để khách xem lại, rồi số tiền cần thanh toán. Màn hình dọc: khối QR ở trên, danh sách món + số tiền ở dưới.
 */
export function QrScreen({ payment, cart }: { payment: QrPayment; cart: CartSnapshot }) {
  const theme = useAppTheme();
  const brand = useBrand();
  const onBrand = brand.primaryContrast;
  const { t } = useTranslation();
  const { s, width, height, portrait } = useScale();
  const { dispatch } = useDisplay();
  const now = useNow(250);

  const remaining = payment.expiresAt - now;
  const warn = remaining <= WARN_MS;
  const lifetime = Math.max(1, payment.expiresAt - payment.issuedAt);
  const progress = Math.min(1, Math.max(0, remaining / lifetime));

  // về 0 thì tự báo hết hạn; POS huỷ đơn rồi gửi giỏ mới sau đó
  useEffect(() => {
    if (remaining <= 0) dispatch({ type: 'payment:expired', orderCode: payment.orderCode });
  }, [remaining, payment.orderCode, dispatch]);

  // cột trái giờ chứa thêm logo và khối đếm ngược → QR nhỏ lại chút cho vừa chiều cao;
  // màn dọc thì khối QR chỉ chiếm phần trên, chừa chỗ cho danh sách món + số tiền phía dưới
  const qrSize = Math.round(portrait ? Math.min(height * 0.26, width * 0.5) : Math.min(height * 0.43, width * 0.32));
  const qrPadding = s(24);
  // khối đếm ngược rộng bằng khung QR (QR + đệm 2 bên + viền 3 mỗi bên)
  const frameWidth = qrSize + qrPadding * 2 + 6;
  // nền sáng: bình thường viền + chữ đen; sắp hết hạn thì đảo nền đen chữ trắng
  const timerFg = warn ? theme.fill_base : theme.color_text_base;

  return (
    <View style={[styles.root, portrait && styles.column, { backgroundColor: theme.fill_body }]}>
      <View style={[styles.left, portrait && styles.top, { padding: s(40), gap: s(20) }]}>
        <BrandLogo surface="light" width={s(260)} height={s(92)} />
        <Txt style={{ fontFamily: fontFamily.black, fontSize: s(38), lineHeight: s(46), textAlign: 'center' }}>
          {t('display.qr.title')}
        </Txt>
        <View
          style={[
            styles.qrFrame,
            { borderColor: theme.border_color_base, padding: qrPadding, borderRadius: s(16) },
          ]}>
          <QRCode value={payment.qrCode} size={qrSize} ecl="M" />
        </View>

        <View
          style={[
            styles.timer,
            {
              width: frameWidth,
              paddingHorizontal: s(20),
              paddingVertical: s(14),
              borderRadius: s(12),
              gap: s(10),
              backgroundColor: warn ? theme.color_text_base : 'transparent',
              borderColor: theme.color_text_base,
            },
          ]}>
          <View style={[styles.row, { gap: s(10) }]}>
            <Icon name="timer" size={s(24)} color={timerFg} />
            <Txt color={timerFg} style={{ flex: 1, fontSize: s(18), lineHeight: s(26) }}>
              {warn ? t('display.qr.expiringSoon') : t('display.qr.expiresIn')}
            </Txt>
            <Txt color={timerFg} style={{ fontFamily: fontFamily.black, fontSize: s(44), lineHeight: s(52) }}>
              {mmss(remaining)}
            </Txt>
          </View>
          <View
            style={[
              styles.track,
              { height: s(6), backgroundColor: warn ? withAlpha(theme.fill_base, 0.3) : '#D0D0D0' },
            ]}>
            <View style={{ width: `${progress * 100}%`, height: '100%', backgroundColor: timerFg }} />
          </View>
        </View>
      </View>

      <View
        style={[
          portrait ? styles.flex : { width: '40%' },
          { padding: portrait ? s(36) : s(48), gap: s(24), backgroundColor: brand.primary },
        ]}>
        {/* khách xem lại đơn trước, rồi mới tới số tiền cần trả: cùng kiểu dòng món với màn giỏ hàng (ảnh, size,
            tuỳ chọn, món trong combo), chữ cùng màu chữ của cột; chiếm phần còn lại của cột, nhiều món thì cuộn */}
        <View style={styles.lines}>
          <ScrollView style={styles.flex}>
            {cart.lines.map((line) => (
              <LineRow key={line.id} line={line} onBrandSurface />
            ))}
          </ScrollView>
        </View>

        <View style={{ gap: s(6) }}>
          <Txt color={onBrand} muted style={{ fontSize: s(20), lineHeight: s(28) }}>
            {t('display.qr.amount')}
          </Txt>
          <Txt
            color={onBrand}
            adjustsFontSizeToFit
            numberOfLines={1}
            style={{ fontFamily: fontFamily.black, fontSize: s(72), lineHeight: s(84) }}>
            {formatVnd(payment.amount)}
          </Txt>
          <Txt color={onBrand} muted style={{ fontSize: s(18), lineHeight: s(26) }}>
            {t('display.qr.orderCode', { code: payment.orderCode })}
          </Txt>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row' },
  column: { flexDirection: 'column' },
  left: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  // màn dọc: khối QR cao vừa nội dung, phần còn lại cho danh sách món
  top: { flex: 0 },
  flex: { flex: 1 },
  lines: { flex: 1, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center' },
  qrFrame: { backgroundColor: '#FFFFFF', borderWidth: 3 },
  timer: { borderWidth: 2 },
  track: { borderRadius: 999, overflow: 'hidden' },
});
