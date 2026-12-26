import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Bar } from '@/components/CourseUI';
import { ApricotIcon, PialaIcon, StarIcon } from '@/components/icons';
import { JourneyPage } from '@/components/Journey';
import { silk } from '@/components/Silk';
import { T, ui } from '@/components/ui';
import { week } from '@/lib/journey';
import { currentStreak } from '@/lib/rules';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/lib/theme';
import { WRITING_LEVELS } from '@/lib/writing';

const names = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const label = (day: Date) => `${day.getDate()} ${months[day.getMonth()]}`;

export default function Statistics() {
  const { progress, content, now } = useStore();
  const [selected, select] = useState('');
  if (!progress) return null;
  const days = week(progress, new Date(now));
  const chosen = days.find(d => d.date === selected) ?? days[6];
  const active = days.filter(d => d.lessons + d.stories > 0).length;
  const peak = Math.max(1, ...days.map(d => d.lessons + d.stories));
  const earned = days.reduce((sum, d) => sum + d.earned, 0);
  const spent = days.reduce((sum, d) => sum + d.spent, 0);
  const stars = Object.values(progress.levels).reduce((sum, l) => sum + l.stars, 0);
  const course = [
    { text: 'Шёлковый путь', all: content.levels.length, done: content.levels.filter(l => progress.levels[l.id]).length },
    { text: 'Письмо', all: WRITING_LEVELS.length, done: WRITING_LEVELS.filter(l => progress.levels[l.id]).length },
    { text: 'Истории', all: content.stories.length, done: content.stories.filter(s => progress.stories[s.id]).length },
  ];
  return (
    <JourneyPage page="statistics" title={`Дни занятий · ${active}/7`}
      detail={`${label(days[0].day)} — ${label(days[6].day)}\nАбрикосы   +${earned}  /  ${-spent}`}>
      <View style={[ui.card, s.card]}>
        <T variant="h2">Занятия за неделю</T>
        <View style={[ui.row, { gap: 2 }]}>
          {days.map(d => {
            const count = d.lessons + d.stories;
            const current = chosen === d;
            const color = current ? colors.sea : colors.muted;
            return (
              <Pressable key={d.date} accessibilityRole="button" accessibilityState={{ selected: current }}
                accessibilityLabel={`${label(d.day)}, занятий ${count}`} onPress={() => select(d.date)}
                style={[s.column, current && { backgroundColor: colors.okTint }]}>
                <Text style={[silk.fine, { color }]}>{count}</Text>
                <View style={s.track}>
                  <View style={{ height: count ? Math.max(6, 76 * count / peak) : 3, backgroundColor: count ? current ? colors.sea : colors.gold : colors.line, borderRadius: 6 }} />
                </View>
                <Text style={[silk.fine, { color }]}>{names[d.day.getDay()]}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={silk.fine}>Нажми на день, чтобы узнать подробности.</Text>
        <View style={[silk.paper, { padding: 12, gap: 5 }]}>
          <View style={ui.row}>
            <Text style={[ui.label, { flex: 1 }]}>{chosen === days[6] ? 'Сегодня' : label(chosen.day)}</Text>
            <ApricotIcon size={19} />
            <Text style={[ui.label, { color: colors.apricotInk }]}>+{chosen.earned} / {-chosen.spent}</Text>
          </View>
          <T variant="muted">Уроков — {chosen.lessons}, из них без ошибок — {chosen.perfect}</T>
          <T variant="muted">Письмо — {chosen.writing} · Истории — {chosen.stories}</T>
          <T variant="muted">Награды за задания — {chosen.claimed.length} из 3</T>
        </View>
      </View>
      <View style={[ui.card, s.card]}>
        <T variant="h2">За всё время</T>
        {course.map(c => (
          <View key={c.text} style={{ gap: 7 }}>
            <View style={ui.row}>
              <Text style={[ui.label, { flex: 1 }]}>{c.text}</Text>
              <Text style={silk.fine}>{c.done} / {c.all}</Text>
            </View>
            <View style={ui.row}><Bar value={c.done / Math.max(1, c.all)} color={colors.sea} /></View>
          </View>
        ))}
        <View style={[ui.row, { flexWrap: 'wrap', marginTop: 6 }]}>
          <View style={ui.row}><StarIcon size={24} color={colors.gold} /><Text style={s.total}>Звёзд — {stars}</Text></View>
          <View style={ui.row}><PialaIcon size={24} /><Text style={s.total}>Серия — {currentStreak(progress, new Date(now))} дн.</Text></View>
        </View>
      </View>
      <T variant="muted">График ведётся с версии 1.2. В нём учитываются уроки, повторы, работа над ошибками и впервые пройденные истории. Письмо входит в число уроков.</T>
    </JourneyPage>
  );
}

const s = StyleSheet.create({
  card: { padding: 16, gap: 12 },
  column: { flex: 1, borderRadius: 13, paddingVertical: 8, gap: 6, alignItems: 'center' },
  track: { height: 76, width: '56%', maxWidth: 36, justifyContent: 'flex-end' },
  total: { fontFamily: fonts.bold, color: colors.tile, fontSize: 15 },
});
