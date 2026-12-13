import { useLocalSearchParams } from 'expo-router';

import { parseAddEntryType } from '@/components/add/AddFormPrimitives';
import { AddScreen } from '@/screens/AddScreen';

export default function AddRoute() {
  const { type, mode } = useLocalSearchParams<{ type?: string; mode?: string }>();
  return (
    <AddScreen
      initialType={parseAddEntryType(type)}
      initialMode={mode}
    />
  );
}
