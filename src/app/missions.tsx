import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Bar } from '@/components/CourseUI';
import { ApricotIcon, CheckIcon } from '@/components/icons';
import { JourneyPage } from '@/components/Journey';
import { silk } from '@/components/Silk';
import { Button, T, ui } from '@/components/ui';
import { dailyMissions } from '@/lib/journey';
import { dayKey } from '@/lib/rules';
import { useStore } from '@/lib/store';
import { colors } from '@/lib/theme';

export default function Missions() {
  const { progress, now, claim, showToast } = useStore();
  if (!progress) return null;
  const date = dayKey(new Date(now));
  const list = dailyMissions(progress, date);
  const done = list.filter(m => m.claimed).length;
  const total = list.reduce((sum, m) => sum + m.bonus, 0);
  const left = list.reduce((sum, m) => sum + (m.claimed ? 0 : m.bonus), 0);
  return (
    <JourneyPage page="missions" title={done === list.length ? 'Барикалла!' : `Награды · ${done} из ${list.length}`}
      detail={done === list.length ? `Все ${total} абрикосов у тебя. До завтра!` : `До полуночи можно получить ещё ${left} абрикосов.`}>
      {list.map(m => (
        <View key={m.id} style={[ui.card, { padding: 16, gap: 9 }, m.ready && { borderColor: colors.sea }]}>
          <View style={ui.row}>
            <T variant="h2" style={{ flex: 1 }}>{m.title}</T>
            <View style={[ui.row, { backgroundColor: colors.goldTint, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 16, gap: 3 }]}>
              <Text style={[ui.label, { color: colors.apricotInk }]}>+{m.bonus}</Text>
              <ApricotIcon size={20} />
            </View>
          </View>
          <T variant="muted">{m.text}</T>
          <View style={ui.row}>
            <Bar value={m.count / m.goal} color={m.ready || m.claimed ? colors.ok : colors.gold} />
            <Text style={silk.fine}>{m.count} / {m.goal}</Text>
          </View>
          {m.claimed ? (
            <View style={ui.row}>
              <CheckIcon size={20} color={colors.ok} />
              <Text style={[ui.label, { color: colors.ok }]}>Награда получена</Text>
            </View>
          ) : m.ready ? (
            <Button title={`Забрать +${m.bonus}`} variant="ok" onPress={() => {
              if (claim(m.id, date)) showToast(`+${m.bonus} абрикосов!${done + 1 === list.length ? ' Все задания дня выполнены.' : ''}`);
            }} />
          ) : (
            <Button title={m.id === 'writing' ? 'К письму' : 'К урокам'} variant="ghost"
              onPress={() => router.navigate(m.id === 'writing' ? '/alphabet' : '/')} />
          )}
        </View>
      ))}
      <T variant="muted">Задания обновляются в полночь по местному времени. Бонусы поступают на баланс. Для цели дня учитываются награды за занятия.</T>
    </JourneyPage>
  );
}
