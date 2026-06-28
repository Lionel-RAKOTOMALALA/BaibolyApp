import React from 'react';
import {
  View,
  Text,
  Modal,
  FlatList,
  StyleSheet,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { AnimatedPressable } from './AnimatedPressable';
import { scale, fontScale } from '../utils/responsive';

interface Props {
  visible: boolean;
  title: string;
  options: number[];
  selected: number;
  onSelect: (n: number) => void;
  onClose: () => void;
}

export function VersePickerModal({ visible, title, options, selected, onSelect, onClose }: Props) {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <View />
      </Pressable>
      <View style={[styles.sheet, { backgroundColor: theme.card, paddingBottom: Math.max(insets.bottom, scale(16)), borderTopLeftRadius: scale(24), borderTopRightRadius: scale(24) }]}>
        <View style={[styles.handle, { backgroundColor: theme.border }]} />
        <Text style={[styles.title, { color: theme.text, fontSize: fontScale(17) }]}>{title}</Text>
        <FlatList
          data={options}
          keyExtractor={(item) => String(item)}
          numColumns={6}
          columnWrapperStyle={[styles.row, { gap: scale(8) }]}
          contentContainerStyle={{ padding: scale(16) }}
          renderItem={({ item }) => {
            const isActive = item === selected;
            return (
              <AnimatedPressable
                style={[
                  styles.cell,
                  {
                    width: scale(50),
                    height: scale(50),
                    borderRadius: scale(14),
                    backgroundColor: isActive ? theme.primary : theme.background,
                    borderWidth: isActive ? 0 : 1,
                    borderColor: theme.border,
                  },
                ]}
                onPress={() => { onSelect(item); onClose(); }}
                scaleDown={0.9}>
                <Text style={[styles.cellText, { color: isActive ? '#FFF' : theme.text, fontSize: fontScale(16) }]}>
                  {item}
                </Text>
              </AnimatedPressable>
            );
          }}
          style={{ maxHeight: scale(300) }}
          showsVerticalScrollIndicator={false}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  sheet: {
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: scale(10),
    marginBottom: scale(4),
  },
  title: {
    fontWeight: '700',
    textAlign: 'center',
    paddingVertical: scale(8),
  },
  row: { justifyContent: 'flex-start', marginBottom: scale(8) },
  cell: {
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: 44,
    minWidth: 44,
  },
  cellText: { fontWeight: '700' },
});
