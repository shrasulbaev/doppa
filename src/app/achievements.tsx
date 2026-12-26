import { StyleSheet, Text, View } from 'react-native';

import { Bar } from '@/components/CourseUI';
import { BookIcon, CheckIcon, LockIcon, PathIcon, PialaIcon, StarIcon } from '@/components/icons';
import { Illustration, JourneyPage } from '@/components/Journey';
import { Rosette, silk } from '@/components/Silk';
import { T, ui } from '@/components/ui';
import { achievements } from '@/lib/journey';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/lib/theme';

function Stamp({ id }: { id: string }) {
  switch (id) {
    case 'story': return <BookIcon color={colors.sea} size={30} />;
    case 'first': return <PathIcon color={colors.blue} size={30} />;
    case 'bazaar': return <Illustration page="bazaar" size={34} />;
    case 'pen': return <Text style={{ fontFamily: fonts.arabic, fontSize: 24, color: colors.sea }}>ئە</Text>;
    case 'daily': return <Illustration page="missions" size={34} />;
    case 'perfect': return <StarIcon color={colors.gold} size={34} />;
    case 'week': return <PialaIcon size={34} />;
    case 'ten': return <Rosette size={34} color={colors.red} />;
    default: return <Illustration page="achievements" size={36} />;
  }
}

export default function Achievements() {
  const { progress, now } = useStore();
  if (!progress) return null;
  const badges = achievements(progress, new Date(now)).sort((a, b) => Number(b.unlocked) - Number(a.unlocked));
  const count = badges.filter(m => m.unlocked).length;
  return (
    <JourneyPage page="achievements" title={`Открыто ${count} из ${badges.length}`}
      detail={count === badges.length ? 'Вся коллекция собрана!' : 'Значки открываются сами и остаются в коллекции.'}>
      {badges.map(m => (
        <View key={m.id} style={[ui.row, ui.card, s.row, m.unlocked && { borderColor: colors.rule }]}>
          <View style={[s.seal, m.unlocked && { backgroundColor: colors.goldTint, borderColor: '#EFB34C' }]}>
            {m.unlocked ? <Stamp id={m.id} /> : <LockIcon size={24} color={colors.muted} />}
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <View style={ui.row}>
              <T style={{ flex: 1, fontFamily: fonts.black, fontSize: 17 }}>{m.title}</T>
              {m.unlocked && <CheckIcon size={22} color={colors.ok} />}
            </View>
            <T variant="muted">{m.text}</T>
            {!m.unlocked && m.goal > 1 && (
              <View style={ui.row}>
                <Bar value={m.count / m.goal} color={colors.sea} />
                <Text style={silk.fine}>{m.count} / {m.goal}</Text>
              </View>
            )}
          </View>
        </View>
      ))}
    </JourneyPage>
  );
}

const s = StyleSheet.create({
  row: { gap: 14, padding: 14 },
  seal: {
    width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center',
    backgroundColor: colors.bg, borderColor: colors.line, borderWidth: 2,
  },
});
