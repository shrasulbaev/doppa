import { ScrollView, View } from 'react-native';
import { useStore } from '@/lib/store';
import { Panorama, silk } from './Silk';
import { Button, T, Toast, ui } from './ui';

/** Не предлагаем создать пустой профиль, пока не получили ответ сервера. */
export function AccountGate() {
  const { guest, session, progress, syncState, resolveGuest, retry, signOut } = useStore();
  const failed = syncState === 'offline' || syncState === 'storage';
  return (
    <>
      <ScrollView style={ui.screen} contentContainerStyle={[ui.pad, { flexGrow: 1, justifyContent: 'center', paddingVertical: 60 }]}>
        <View style={{ marginHorizontal: -20 }}>
          <Panorama compact who={guest?.avatar} />
          <View style={[silk.front, { gap: 14 }]}>
            <T variant="eyebrow">Doppa · {guest ? 'Перенос профиля' : 'Синхронизация'}</T>
            {failed ? (
              <>
                <T variant="h1">Не удалось открыть прогресс</T>
                <T>{syncState === 'storage'
                  ? 'Проверь свободное место и доступ к хранилищу. Сохранённые данные не удалены.'
                  : 'Проверь подключение к интернету и повтори загрузку. Новый профиль пока не создан.'}</T>
                <Button title="Повторить загрузку" onPress={retry} />
                {!!progress && !!session && !!guest && (
                  <Button variant="ghost" title="Продолжить без переноса гостя" onPress={() => resolveGuest(false)} />
                )}
              </>
            ) : guest && session && syncState === 'saved' ? (
              <>
                <T variant="h1">Перенести прогресс?</T>
                <T>Гостевой профиль «{guest.name}» · уровней пройдено {Object.keys(guest.levels).length}.</T>
                <T>Аккаунт {session.user.email || session.user.phone}</T>
                <T variant="muted">{progress
                  ? 'Объединим уроки, истории, достижения и покупки. Оставим лучшие звёзды и больший баланс абрикосов. Имя и учитель останутся из аккаунта.'
                  : 'Сохраним твои уроки, абрикосы, покупки, достижения, имя и учителя в этом аккаунте.'}</T>
                <Button title="Перенести прогресс" onPress={() => resolveGuest(true)} />
                <Button variant="ghost" title="Оставить гостя отдельно" onPress={() => resolveGuest(false)} />
              </>
            ) : <T>Загружаем прогресс…</T>}
          </View>
        </View>
        {!!session && <Button variant="ghost" title="Выйти" onPress={signOut} />}
      </ScrollView>
      <Toast />
    </>
  );
}
