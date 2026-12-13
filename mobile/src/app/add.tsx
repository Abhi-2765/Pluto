import { useLocalSearchParams } from 'expo-router';

import { parseAddEntryType } from '@/utils/addEntry';
import { AddScreen } from '@/screens/add/AddScreen';

export default function AddRoute() {
  const { type, mode } = useLocalSearchParams<{ type?: string; mode?: string }>();
  return (
    <AddScreen
      initialType={parseAddEntryType(type)}
      initialMode={mode}
    />
  );
}
