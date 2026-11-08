import { useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useAppStore } from '@/store/useAppStore';
import { PromiseCard } from '@/components/PromiseCard';
import { Chip, Empty, Field, Page, ScreenHeader, ui } from '@/components/ui';
import { t } from '@/locales';
export default function History() {
  const promises = useAppStore((s) => s.promises),
    now = useAppStore((s) => s.now);
  const [search, setSearch] = useState(''),
    [person, setPerson] = useState(''),
    [status, setStatus] = useState('all'),
    [asc, setAsc] = useState(false);
  const records = useMemo(
    () =>
      promises
        .filter(
          (p) =>
            (p.status === 'completed' || p.status === 'cancelled') &&
            (status === 'all' || p.status === status) &&
            `${p.title} ${p.personName}`.toLowerCase().includes(search.toLowerCase()) &&
            p.personName.toLowerCase().includes(person.toLowerCase()),
        )
        .sort((a, b) => (asc ? 1 : -1) * a.updatedAt.localeCompare(b.updatedAt)),
    [promises, status, search, person, asc],
  );
  return (
    <Page scroll={false}>
      <FlatList
        data={records}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <PromiseCard promise={item} now={now} />}
        ListHeaderComponent={
          <View>
            <ScreenHeader title={t.historyTitle} subtitle={t.historySubtitle} back={false} />
            <View style={ui.stack}>
              <Field
                accessibilityLabel={t.search}
                placeholder={t.search}
                value={search}
                onChangeText={setSearch}
              />
              <Field
                accessibilityLabel={t.personFilter}
                placeholder={t.personFilter}
                value={person}
                onChangeText={setPerson}
              />
              <View style={ui.wrap}>
                {(['all', 'completed', 'cancelled'] as const).map((key) => (
                  <Chip
                    key={key}
                    title={t[key]}
                    selected={status === key}
                    onPress={() => setStatus(key)}
                  />
                ))}
              </View>
              <Chip title={asc ? t.oldest : t.newest} onPress={() => setAsc(!asc)} />
            </View>
            <View style={{ height: 22 }} />
          </View>
        }
        ListEmptyComponent={<Empty title={t.quietTitle} body={t.quietBody} />}
      />
    </Page>
  );
}
