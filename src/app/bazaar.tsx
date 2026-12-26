import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Avatar } from '@/components/Avatar';
import { ApricotIcon, CheckIcon, PialaIcon, PomegranateIcon } from '@/components/icons';
import { JourneyPage } from '@/components/Journey';
import { Decision, silk, SkyPreview } from '@/components/Silk';
import { T, ui } from '@/components/ui';
import { equipped, products, type Product } from '@/lib/journey';
import { HEART_PRICE, MAX_HEARTS, repairableStreak, STREAK_REPAIR_PRICE } from '@/lib/rules';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/lib/theme';

type Offer = { title: string; price: number; art: ReactNode; detail: string; buy: () => boolean };

export default function Bazaar() {
  const { now, progress, hearts, buyHeart, repairStreak, purchase, equip, showToast } = useStore();
  const [confirm, setConfirm] = useState<Offer | null>(null);
  if (!progress) return null;
  const { xp, avatar, journey } = progress;
  const rescue = repairableStreak(progress, new Date(now));

  function offer(item: Offer, unavailable?: string, product?: Product) {
    const owned = product && journey?.owned?.includes(product.id);
    const active = product && progress && equipped(progress, product.slot)?.id === product.id;
    const short = item.price - xp;
    const disabled = !!unavailable || (!owned && short > 0);
    const action = active ? 'Снять' : owned ? 'Выбрать' : `Купить за ${item.price}`;
    const info = unavailable || (active ? 'Выбрано' : owned ? 'В коллекции' : short > 0 ? `Не хватает ${short}` : 'Купить');
    return (
      <Pressable key={item.title} accessibilityRole="button" accessibilityState={{ disabled }}
        accessibilityLabel={`${item.title}. ${disabled ? info : action}`} disabled={disabled}
        style={({ pressed }) => [ui.card, ui.row, s.row, active && s.active, pressed && { opacity: 0.68 }]}
        onPress={() => {
          if (product && owned) {
            if (equip(product.slot, active ? '' : product.id)) showToast(active ? 'Вернули обычное оформление' : `Выбрано «${item.title}»`);
          } else {
            setConfirm(item);
          }
        }}>
        <View style={{ alignItems: 'center', width: 82 }}>{item.art}</View>
        <View style={{ flex: 1, gap: 5 }}>
          <Text style={s.title}>{item.title}</Text>
          <View style={[ui.row, { gap: 6, flexWrap: 'wrap' }]}>
            {owned ? <CheckIcon color={colors.ok} size={18} /> : (
              <View style={[ui.row, { gap: 2 }]}>
                <ApricotIcon size={20} />
                <Text style={[ui.label, { color: colors.apricotInk }]}>{item.price}</Text>
              </View>
            )}
            <Text style={[silk.fine, !disabled && { color: colors.sea }]}>{info}</Text>
            {owned && <Text style={s.action}>{action}</Text>}
          </View>
        </View>
        {!disabled && <Text style={s.next}>›</Text>}
      </Pressable>
    );
  }

  function accessory(item: Product) {
    const sky = item.slot === 'sky';
    return offer({
      title: item.title, price: item.price, buy: () => purchase(item.id),
      art: sky ? <SkyPreview product={item} /> : (
        <Avatar who={avatar} width={64} height={68} style={{ borderColor: item.color, borderWidth: 4 }} />
      ),
      detail: (sky ? 'Изменится небо над городами.' : 'Рамка появится в профиле и рядом с балансом.') +
        ' Оформление останется у тебя. Его можно снимать и выбирать бесплатно.',
    }, undefined, item);
  }

  return (
    <JourneyPage page="bazaar" title="Лавка у ворот" detail="Принимаем только абрикосы. Их дают за занятия и задания.">
      {confirm && <Decision title={`Купить «${confirm.title}»?`} icon={confirm.art}
        text={`${confirm.detail}\nОстанется абрикосов — ${Math.max(0, xp - confirm.price)}.`}
        confirm={`Купить за ${confirm.price}`} onCancel={() => setConfirm(null)} onConfirm={() => {
          showToast(confirm.buy() ? `Куплено «${confirm.title}»` : 'Покупка недоступна. Проверь баланс и коллекцию.');
        }} />}
      <T variant="h2">Для занятий</T>
      {offer({ title: 'Гранат', price: HEART_PRICE, art: <PomegranateIcon size={52} />, buy: buyHeart,
        detail: 'Добавит одну жизнь. Бесплатно гранат вырастает за полчаса.',
      }, hearts === MAX_HEARTS ? 'Все жизни на месте' : undefined)}
      {offer({ title: 'Спасение серии', price: STREAK_REPAIR_PRICE, art: <PialaIcon size={52} />, buy: repairStreak,
        detail: `Сохрани серию за вчера (дней подряд — ${rescue}). Сегодня нужно завершить занятие.`,
      }, !rescue ? 'После одного пропуска' : undefined)}
      <T variant="h2">Панорамы городов</T>
      {products.filter(p => p.slot === 'sky').map(accessory)}
      <T variant="h2">Рамки учителя</T>
      {products.filter(p => p.slot === 'frame').map(accessory)}
      <T variant="muted">Оформление включается сразу после покупки. Нажми на него ещё раз, чтобы вернуть привычный вид.</T>
    </JourneyPage>
  );
}

const s = StyleSheet.create({
  row: { paddingHorizontal: 12, paddingVertical: 12, gap: 12, minHeight: 86 },
  title: { fontFamily: fonts.black, color: colors.ink, fontSize: 17, lineHeight: 23 },
  active: { borderColor: colors.sea, backgroundColor: '#F1FFF9' },
  action: { color: colors.blueDark, fontFamily: fonts.black, fontSize: 13 },
  next: { fontSize: 26, fontFamily: fonts.bold, color: colors.sea },
});
