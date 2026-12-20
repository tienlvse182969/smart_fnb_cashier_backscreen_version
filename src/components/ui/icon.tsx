import {
  Check,
  Cast,
  CircleCheck,
  Clock,
  CupSoda,
  Globe,
  Hourglass,
  Link2,
  MonitorCheck,
  MonitorSmartphone,
  QrCode,
  Receipt,
  ReceiptText,
  Settings,
  ShoppingBag,
  Smartphone,
  Timer,
  Unlink,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  WifiOff,
  type LucideIcon,
} from 'lucide-react-native';

import { useAppTheme } from '@/src/theme/use-theme';

export const Icons = {
  brand: UtensilsCrossed,
  cast: Cast,
  cart: ShoppingBag,
  receipt: Receipt,
  payment: ReceiptText,
  check: Check,
  done: CircleCheck,
  qr: QrCode,
  timer: Timer,
  clock: Clock,
  drink: CupSoda,
  hourglass: Hourglass,
  phone: Smartphone,
  link: Link2,
  monitor: MonitorSmartphone,
  paired: MonitorCheck,
  offline: WifiOff,
  globe: Globe,
  unpair: Unlink,
  sound: Volume2,
  soundOff: VolumeX,
  settings: Settings,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof Icons;

export function Icon({
  name,
  size = 20,
  color,
  strokeWidth = 2,
}: {
  name: IconName;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const theme = useAppTheme();
  const Cmp = Icons[name];
  return <Cmp size={size} color={color ?? theme.color_text_base} strokeWidth={strokeWidth} />;
}
