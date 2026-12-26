// Разговорник: все слова словаря по темам, с озвучкой
import { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Chapter, silk } from '@/components/Silk';
import { SpeakButton, T, ui } from '@/components/ui';
import { useSpeech } from '@/lib/speech';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/lib/theme';

export default function PhrasebookTab() {
  const { content } = useStore();
  const { speak } = useSpeech();
  const topics = useMemo(() => Array.from(new Set(content.words.map((w) => w.topic))), [content.words]);
  const [topic, setTopic] = useState(topics[0]);
  const list = content.words.filter((w) => w.topic === topic);

  return (
    <FlatList
      data={list}
      keyExtractor={(w) => String(w.id)}
      contentContainerStyle={[ui.pad, { gap: 10 }]}
      ListHeaderComponent={
        <View style={{ gap: 12, marginBottom: 4 }}>
          <Chapter title="Разговорник" label={`Темы · ${topics.length}`} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} accessibilityRole="tablist">
            {topics.map((t) => {
              const on = t === topic;
              return (
                <Pressable
                  key={t}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  onPress={() => setTopic(t)}
                  style={[s.chip, on && s.chipOn]}>
                  <Text style={[s.chipText, on && { color: '#fff' }]}>{t}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      }
      renderItem={({ item: w }) => (
        <View style={[ui.card, ui.row, s.row]}>
          <View style={[silk.ribbon, { flex: 1, gap: 2 }]}>
            <View style={[ui.row, { justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', rowGap: 0 }]}>
              <Text style={s.ug}>{w.ug}</Text>
              {!!w.arabic && <T variant="arabic" style={{ fontSize: 23, color: colors.sea, flexShrink: 1 }}>{w.arabic}</T>}
            </View>
            <T variant="muted" style={{ fontSize: 16, color: colors.muted }}>{w.ru}</T>
          </View>
          <SpeakButton label={`Прослушать ${w.ug}`} onPress={() => speak(w)} />
        </View>
      )}
    />
  );
}

const s = StyleSheet.create({
  chip: { minHeight: 44, paddingHorizontal: 16, borderRadius: 14, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, justifyContent: 'center' },
  chipOn: { borderColor: colors.sea, backgroundColor: colors.sea },
  chipText: { fontFamily: fonts.bold, fontSize: 14, color: colors.muted },
  row: { padding: 14, borderRadius: 16, backgroundColor: colors.paper, borderColor: colors.rule },
  ug: { fontFamily: fonts.black, fontSize: 20, color: colors.ink, flexShrink: 1 },
});
