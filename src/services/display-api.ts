import { apiClient } from '@/src/lib/api-client';

/** Trạng thái màn hình khách do POS gửi — giống hệt `DisplaySnapshot` của app thu ngân. */
export type DisplaySnapshotState = 'IDLE' | 'CART' | 'PAYMENT_PENDING' | 'PAYMENT_QR' | 'PAID';

/**
 * Tuỳ chọn (trừ size); `group` = tên nhóm (POS bản cũ không gửi) để hiện "Đường: Ít đường";
 * `isDefault` để chỉ in đậm tuỳ chọn khác mặc định.
 */
export type DisplayDetailOption = { group?: string; label: string; isDefault: boolean };
/** Topping của một ly/phần, `quantity` tính theo ly. */
export type DisplayDetailTopping = { name: string; quantity: number };

export type DisplayComboComponentDetail = {
  name: string;
  quantity: number;
  size?: string;
  /** tên nhóm size, vd. "Kích cỡ" → hiện "Kích cỡ M" */
  sizeGroup?: string;
  /** ảnh món, đường dẫn tương đối `/uploads/...` (POS bản cũ không gửi) */
  image?: string;
  options: DisplayDetailOption[];
  toppings: DisplayDetailTopping[];
};

/**
 * Chi tiết có cấu trúc POS gửi kèm (size tách riêng, topping, món trong combo).
 * POS bản cũ không gửi → chỉ còn `options` dạng chữ.
 */
export type DisplayItemDetail = {
  size?: string;
  sizeGroup?: string;
  options: DisplayDetailOption[];
  toppings: DisplayDetailTopping[];
  /** có khi dòng là combo */
  components?: DisplayComboComponentDetail[];
};

export type DisplaySnapshot = {
  state: DisplaySnapshotState;
  items: {
    key: string;
    name: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    options: string[];
    detail?: DisplayItemDetail;
    note?: string;
    /** ảnh món / combo, đường dẫn tương đối `/uploads/...` (POS bản cũ không gửi) */
    image?: string;
  }[];
  totalAmount: number;
  orderCode?: string;
  callNumber?: number;
  paymentMethod?: string;
  /** chuỗi QR PayOS — màn hình tự vẽ, không tải ảnh */
  qrCode?: string;
  /** ISO time */
  qrExpiresAt?: string;
};

export type DisplayBranding = {
  displayName: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
};

/**
 * Áp phích Owner cấu hình cho cả chuỗi. Backend chỉ trả cái đang bật, đã xếp đúng thứ tự xoay vòng.
 * `imageUrl` là đường dẫn tương đối `/uploads/posters/...` (nằm ngoài `/api/v1`).
 */
export type DisplayPosterDto = {
  id: string;
  title: string;
  imageUrl: string;
  /** thời gian hiện trước khi chuyển ảnh kế, 3–60 giây */
  durationSeconds: number;
};

export type DisplayContext = {
  station: { id: string; name: string };
  branch: { id: string; name: string };
  currency: string;
  /** không có ở backend cũ → giữ danh sách đang có; mảng rỗng = Owner chưa bật áp phích nào */
  posters?: DisplayPosterDto[];
  branding: DisplayBranding;
  /** số phiên bản giỏ do server cấp theo quầy (BR-46) */
  version: number;
  snapshot: DisplaySnapshot;
};

export type PairingCodeResponse = {
  pairingId: string;
  code: string;
  /** token thiết bị — chỉ dùng được sau khi thu ngân nhập mã trên POS */
  deviceToken: string;
  /** ISO time */
  expiresAt: string;
};

/** Xin mã ghép 6 số (11.10). Không cần đăng nhập. */
export async function createPairingCode() {
  const { data } = await apiClient.post<PairingCodeResponse>('/device-pairing/codes', {
    deviceType: 'CUSTOMER_DISPLAY',
  });
  return data;
}

/**
 * Quầy đã ghép + trạng thái màn hình hiện tại. Token chưa được ghép, đã bị thu hồi → 403;
 * quầy ngừng dùng → 404.
 */
export async function fetchDisplayContext(deviceToken: string) {
  const { data } = await apiClient.get<DisplayContext>('/public/customer-display/context', {
    headers: { Authorization: `Bearer ${deviceToken}` },
  });
  return data;
}
