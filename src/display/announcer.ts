import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';

import i18n, { type AppLanguage } from '@/src/i18n';
import { getPaymentSoundSettings, shouldAnnounce } from './sound-settings';

/**
 * Thông báo bằng âm thanh trên màn hình khách: phát một tiếng (file mp3) rồi đọc to một câu.
 * - Thanh toán thành công: chuông "ting" + "Thanh toán thành công, 35 nghìn đồng" (theo cài đặt trong menu)
 * - Ghép đôi với POS xong: tiếng kết nối + "Đã kết nối thành công"
 * - Bị ngắt khỏi quầy: tiếng ngắt kết nối + "Đã ngắt kết nối"
 *
 * Tiếng phát bằng `expo-audio`; câu đọc dùng `expo-speech` = bộ đọc văn bản của hệ điều hành:
 * Android dùng Google Text-to-Speech (cần có dữ liệu giọng tiếng Việt trên máy), iOS dùng AVSpeechSynthesizer,
 * web dùng speechSynthesis. Câu đọc theo ngôn ngữ đang chọn trên màn hình.
 */

const SOUNDS = {
  paid: require('../../assets/sounds/payment_successully.mp3'),
  connected: require('../../assets/sounds/connected.mp3'),
  disconnected: require('../../assets/sounds/disconnected.mp3'),
};
type SoundName = keyof typeof SOUNDS;

/** Phòng khi không nhận được sự kiện phát xong (lỗi tải file, trình duyệt chặn) — quá hạn thì đọc luôn. */
const SOUND_MAX_MS = 8000;

/** Mỗi tiếng một player dùng chung, tạo lần đầu cần tới. */
const players = new Map<SoundName, AudioPlayer>();
let audioModeSet = false;

function playerFor(name: SoundName): AudioPlayer {
  if (!audioModeSet) {
    audioModeSet = true;
    // iOS: vẫn phát khi máy để chế độ im lặng
    setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  }
  let player = players.get(name);
  if (!player) {
    player = createAudioPlayer(SOUNDS[name]);
    players.set(name, player);
  }
  return player;
}

/** Phát một tiếng từ đầu và chờ phát xong; tiếng khác đang kêu thì dừng lại. */
async function playSound(name: SoundName): Promise<void> {
  players.forEach((p, key) => {
    if (key !== name && p.playing) p.pause();
  });
  const player = playerFor(name);
  await new Promise<void>((resolve) => {
    let finished = false;
    const timer = setTimeout(done, SOUND_MAX_MS);
    const sub = player.addListener('playbackStatusUpdate', (status) => {
      if (status.didJustFinish) done();
    });
    function done() {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      sub.remove();
      resolve();
    }
    player
      .seekTo(0)
      .then(() => player.play())
      .catch(done);
  });
}

const SPEECH_LANG: Record<AppLanguage, string> = { vi: 'vi-VN', en: 'en-US' };

const currentLang = (): AppLanguage => (i18n.language?.startsWith('en') ? 'en' : 'vi');

const UNITS: [number, string][] = [
  [1_000_000_000, 'tỷ'],
  [1_000_000, 'triệu'],
  [1_000, 'nghìn'],
];

/**
 * 35000 → "35 nghìn đồng", 1250500 → "1 triệu 250 nghìn 500 đồng".
 * Không để dấu chấm phân cách nghìn vì giọng đọc hay đọc "35.000" thành "ba mươi lăm chấm không không không".
 */
export function spokenVnd(amount: number, lang: AppLanguage): string {
  let rest = Math.max(0, Math.round(amount));
  if (lang === 'en') return `${rest.toLocaleString('en-US')} dong`;
  if (rest === 0) return '0 đồng';
  const parts: string[] = [];
  for (const [size, unit] of UNITS) {
    const n = Math.floor(rest / size);
    if (n > 0) parts.push(`${n} ${unit}`);
    rest %= size;
  }
  if (rest > 0) parts.push(String(rest));
  return `${parts.join(' ')} đồng`;
}

const normLang = (s: string) => s.toLowerCase().replace('_', '-');

/** Giọng đã chọn theo ngôn ngữ; `null` = máy không có giọng riêng, để hệ thống tự chọn theo `language`. */
const voiceCache = new Map<string, string | null>();

async function pickVoice(language: string): Promise<string | undefined> {
  if (!voiceCache.has(language)) {
    const prefix = language.slice(0, 2).toLowerCase();
    try {
      const voices = (await Speech.getAvailableVoicesAsync()).filter((v) =>
        normLang(v.language ?? '').startsWith(prefix),
      );
      // ưu tiên giọng chất lượng cao, rồi giọng đúng vùng (vi-VN), rồi giọng bất kỳ cùng ngôn ngữ
      const best =
        voices.find((v) => v.quality === Speech.VoiceQuality.Enhanced) ??
        voices.find((v) => normLang(v.language) === normLang(language)) ??
        voices[0];
      voiceCache.set(language, best?.identifier ?? null);
    } catch {
      voiceCache.set(language, null);
    }
  }
  return voiceCache.get(language) ?? undefined;
}

/** Tăng mỗi lần báo; lượt cũ thấy số đã đổi thì bỏ, không đọc chồng lên lượt mới. */
let announceTurn = 0;

/** Phát tiếng rồi đọc câu; thông báo mới cắt thông báo cũ đang dở. Lỗi âm thanh thì bỏ qua, không làm hỏng màn hình. */
async function announce(sound: SoundName, text: (lang: AppLanguage) => string): Promise<void> {
  const lang = currentLang();
  const language = SPEECH_LANG[lang];
  const turn = ++announceTurn;
  try {
    await Speech.stop();
    // chọn giọng song song với lúc phát tiếng để đọc ngay khi tiếng dứt
    const [voice] = await Promise.all([pickVoice(language), playSound(sound).catch(() => {})]);
    if (turn !== announceTurn) return;
    Speech.speak(text(lang), { language, voice, rate: 0.95 });
  } catch {
    // máy không có bộ đọc / trình duyệt chặn âm thanh → chỉ hiện chữ
  }
}

/** Mỗi đơn chỉ đọc một lần, kể cả khi màn hình "đã thanh toán" bị dựng lại. */
let lastPaid: string | undefined;

export async function announcePaid(paid: {
  orderCode?: string;
  amount: number;
  paymentMethod?: string;
}): Promise<void> {
  const key = `${paid.orderCode ?? ''}:${paid.amount}`;
  if (key === lastPaid) return;
  lastPaid = key;
  // menu màn hình (giữ góc 3 giây) chọn bật/tắt và báo cho QR, tiền mặt hay cả hai
  if (!shouldAnnounce(paid.paymentMethod, await getPaymentSoundSettings())) return;
  await announce('paid', (lang) => i18n.t('display.paid.speech', { amount: spokenVnd(paid.amount, lang) }));
}

/** Thu ngân vừa nhập mã trên POS, màn hình đã ghép vào quầy. */
export function announceConnected(): Promise<void> {
  return announce('connected', () => i18n.t('display.pairing.connectedSpeech'));
}

/** Màn hình vừa rời quầy: xoá ghép trên menu, thu ngân đăng xuất hoặc quản lý thu hồi. */
export function announceDisconnected(): Promise<void> {
  return announce('disconnected', () => i18n.t('display.pairing.disconnectedSpeech'));
}
