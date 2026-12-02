import React, { useState, useMemo } from 'react';
import {
  Modal,
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialIcons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useAppTheme } from '../../context/ThemeContext';
import { AppTheme } from '../../constants/theme';
import { inventoryService } from '../../api/services';
import DatePickerField from '../common/DatePickerField';

interface AddFeedInventoryModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function AddFeedInventoryModal({
  visible,
  onClose,
  onSuccess,
}: AddFeedInventoryModalProps) {
  const { theme, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(theme, isDark), [theme, isDark]);

  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [feedName, setFeedName] = useState('Starter Feed');
  const [bagsCount, setBagsCount] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [loading, setLoading] = useState(false);

  const feedOptions = ['Pre-Starter Feed', 'Starter Feed', 'Finisher Feed', 'Broiler Crumble'];

  const handleSubmit = async () => {
    if (!bagsCount.trim() || Number(bagsCount) <= 0) {
      Alert.alert('Required', 'Please enter a valid count of feed bags.');
      return;
    }

    setLoading(true);
    try {
      const parsedDate = date.trim() ? new Date(date.trim()) : new Date();
      const isoDate = isNaN(parsedDate.getTime()) ? new Date().toISOString() : parsedDate.toISOString();

      await inventoryService.createFeedInventory({
        date: isoDate,
        feedName,
        bagsArrivedCount: Number(bagsCount),
        driverName: driverName.trim() || 'Logistics Driver',
        driverPhoneNumber: driverPhone.trim() || 'N/A',
      });

      Alert.alert('Success', `Feed shipment saved: ${bagsCount} bags recorded.`);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setBagsCount('');
      setDriverName('');
      setDriverPhone('');
      setDate(new Date().toISOString().split('T')[0]);
      onSuccess();
      onClose();
    } catch (err: any) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const msg = err.response?.data?.message || err.message || 'Failed to add feed inventory.';
      Alert.alert('Error', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={[styles.container, { paddingBottom: Math.max(insets.bottom + 16, 24) }]}>
          {/* Drag Handle */}
          <View style={styles.dragHandle} />

          {/* Header */}
          <View style={styles.header}>
            <View style={styles.titleRow}>
              <MaterialIcons name="inventory" size={22} color={theme.colors.primary} />
              <Text style={styles.title}>Log Feed Delivery</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Feather name="x" size={20} color={theme.colors.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollForm} contentContainerStyle={styles.form} showsVerticalScrollIndicator={false}>
            {/* Delivery Date */}
            <DatePickerField
              label="DELIVERY DATE"
              value={date}
              onChange={setDate}
            />

            {/* Feed Type Selection Pills */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>FEED TYPE</Text>
              <View style={styles.pillRow}>
                {feedOptions.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={[styles.pill, feedName === opt && styles.pillActive]}
                    onPress={() => setFeedName(opt)}
                  >
                    <Text style={[styles.pillText, feedName === opt && styles.pillTextActive]}>
                      {opt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Bags Count with live kg preview */}
            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>BAGS ARRIVED</Text>
                <Text style={styles.labelHint}>50 kg / bag</Text>
              </View>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                placeholder="e.g. 100"
                placeholderTextColor={theme.colors.textMuted}
                value={bagsCount}
                onChangeText={setBagsCount}
              />
              {/* Quick chips */}
              <View style={styles.quickRow}>
                {[10, 25, 50, 100].map((qty) => (
                  <TouchableOpacity
                    key={qty}
                    style={styles.quickChip}
                    onPress={() => setBagsCount(String((Number(bagsCount) || 0) + qty))}
                  >
                    <Text style={styles.quickChipText}>+{qty}</Text>
                  </TouchableOpacity>
                ))}
                <TouchableOpacity style={styles.quickChipReset} onPress={() => setBagsCount('')}>
                  <Text style={styles.quickChipResetText}>Clear</Text>
                </TouchableOpacity>
              </View>
              {/* Live kg preview */}
              {Number(bagsCount) > 0 && (
                <View style={styles.kgPreview}>
                  <Feather name="package" size={13} color={theme.colors.primary} />
                  <Text style={styles.kgPreviewText}>
                    {(Number(bagsCount) * 50).toLocaleString()} kg total feed
                  </Text>
                </View>
              )}
            </View>

            {/* Driver Name & Phone */}
            <View style={styles.sectionLabel}>
              <Feather name="truck" size={13} color={theme.colors.textMuted} />
              <Text style={styles.sectionLabelText}>DRIVER INFO (OPTIONAL)</Text>
            </View>
            <View style={styles.row}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>DRIVER NAME</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Ravi Kumar"
                  placeholderTextColor={theme.colors.textMuted}
                  value={driverName}
                  onChangeText={setDriverName}
                />
              </View>

              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>CONTACT NUMBER</Text>
                <TextInput
                  style={styles.input}
                  keyboardType="phone-pad"
                  placeholder="e.g. 9876543210"
                  placeholderTextColor={theme.colors.textMuted}
                  value={driverPhone}
                  onChangeText={setDriverPhone}
                />
              </View>
            </View>

            <TouchableOpacity
              style={[styles.submitButton, loading && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <>
                  <Feather name="check-circle" size={16} color="#fff" />
                  <Text style={styles.submitText}>Save Feed Delivery</Text>
                </>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const createStyles = (theme: AppTheme, isDark: boolean) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(15, 23, 42, 0.6)',
      justifyContent: 'flex-end',
    },
    container: {
      backgroundColor: theme.colors.surface,
      borderTopLeftRadius: 24,
      borderTopRightRadius: 24,
      paddingHorizontal: 20,
      paddingTop: 12,
      paddingBottom: 28,
      gap: 16,
      borderWidth: StyleSheet.hairlineWidth || 1,
      borderColor: theme.colors.cardBorder,
    },
    dragHandle: {
      width: 38,
      height: 4,
      borderRadius: 2,
      backgroundColor: theme.colors.cardBorder,
      alignSelf: 'center',
      marginBottom: 4,
    },
    scrollForm: {
      maxHeight: 540,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    title: {
      fontSize: 17,
      fontWeight: '800',
      color: theme.colors.textPrimary,
    },
    subtitle: {
      fontSize: 11,
      color: theme.colors.textMuted,
      marginTop: 1,
    },
    closeButton: {
      padding: 6,
      borderRadius: 9999,
      backgroundColor: theme.colors.surfaceSubtle,
    },
    form: {
      gap: 14,
      paddingBottom: 8,
    },
    inputGroup: {
      gap: 6,
    },
    labelRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    label: {
      fontSize: 10,
      fontWeight: '700',
      color: theme.colors.textMuted,
      letterSpacing: 0.6,
    },
    labelHint: {
      fontSize: 10,
      color: theme.colors.textMuted,
      fontWeight: '500',
    },
    sectionLabel: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 2,
    },
    sectionLabelText: {
      fontSize: 10,
      fontWeight: '700',
      color: theme.colors.textMuted,
      letterSpacing: 0.6,
    },
    pillRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
    },
    pill: {
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 999,
      backgroundColor: theme.colors.surfaceSubtle,
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
    },
    pillActive: {
      backgroundColor: theme.colors.primaryLight,
      borderColor: theme.colors.primaryBorder,
    },
    pillText: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      fontWeight: '600',
    },
    pillTextActive: {
      color: theme.colors.primary,
      fontWeight: '700',
    },
    row: {
      flexDirection: 'row',
      gap: 12,
    },
    input: {
      borderWidth: 1,
      borderColor: theme.colors.cardBorder,
      borderRadius: 10,
      paddingHorizontal: 14,
      paddingVertical: 10,
      fontSize: 15,
      color: theme.colors.textPrimary,
      backgroundColor: theme.colors.surfaceSubtle,
      fontVariant: ['tabular-nums'],
    },
    quickRow: {
      flexDirection: 'row',
      gap: 8,
      marginTop: 4,
      flexWrap: 'wrap',
    },
    quickChip: {
      backgroundColor: theme.colors.surfaceSubtle,
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: 6,
      borderWidth: StyleSheet.hairlineWidth || 1,
      borderColor: theme.colors.cardBorder,
    },
    quickChipText: {
      fontSize: 11,
      fontWeight: '700',
      color: theme.colors.textSecondary,
    },
    quickChipReset: {
      paddingHorizontal: 8,
      paddingVertical: 5,
      borderRadius: 6,
    },
    quickChipResetText: {
      fontSize: 11,
      fontWeight: '600',
      color: theme.colors.textMuted,
    },
    kgPreview: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 6,
      backgroundColor: theme.colors.primaryLight,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: theme.colors.primaryBorder,
    },
    kgPreviewText: {
      fontSize: 12,
      fontWeight: '700',
      color: theme.colors.primary,
    },
    submitButton: {
      backgroundColor: theme.colors.primary,
      paddingVertical: 14,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 8,
      flexDirection: 'row',
      gap: 8,
      shadowColor: '#166534',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.15,
      shadowRadius: 4,
      elevation: 2,
    },
    submitButtonDisabled: {
      opacity: 0.6,
    },
    submitText: {
      color: '#fff',
      fontSize: 15,
      fontWeight: '800',
    },
  });
