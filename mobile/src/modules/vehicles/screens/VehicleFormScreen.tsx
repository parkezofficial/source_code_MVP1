import { useState } from 'react';
import { useRouter } from 'expo-router';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { ScreenHeader } from '@/components/ScreenHeader';
import { VEHICLE_TYPES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import { useAppStore } from '@/store/app.store';
import { useRoleStore } from '@/store/role.store';
import type { VehicleType } from '@/types/TypesDomain';

const VEHICLE_TYPE_OPTIONS: readonly VehicleType[] = [VEHICLE_TYPES.CAR, VEHICLE_TYPES.BIKE];

export function VehicleFormScreen() {
  const router = useRouter();
  const theme = useTheme();
  const addVehicle = useAppStore((s) => s.addVehicle);
  const setSelectedVehicleId = useRoleStore((s) => s.setSelectedVehicleId);

  const [type, setType] = useState<VehicleType>(VEHICLE_TYPES.CAR);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Hatchback');
  const [plate, setPlate] = useState('');
  const [color, setColor] = useState('');
  const [lengthM, setLengthM] = useState('4.2');
  const [widthM, setWidthM] = useState('1.8');
  const [heightM, setHeightM] = useState('1.5');

  const handleSave = () => {
    if (!name.trim() || !plate.trim()) {
      Alert.alert(MESSAGES.vehicles.MISSING_DETAILS_TITLE, MESSAGES.vehicles.MISSING_DETAILS_BODY);
      return;
    }

    const newVehicleId = `veh-${Date.now()}`;
    addVehicle({
      id: newVehicleId,
      name: name.trim(),
      type,
      category:
        category.trim() ||
        (type === VEHICLE_TYPES.CAR
          ? MESSAGES.vehicles.DEFAULT_CATEGORY_CAR
          : MESSAGES.vehicles.DEFAULT_CATEGORY_BIKE),
      plate: plate.trim().toUpperCase(),
      color: color.trim() || MESSAGES.vehicles.DEFAULT_COLOR,
      lengthM: Number.parseFloat(lengthM) || 4.2,
      widthM: Number.parseFloat(widthM) || 1.8,
      heightM: Number.parseFloat(heightM) || 1.5,
      primary: true,
    });
    setSelectedVehicleId(newVehicleId);

    router.back();
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title={MESSAGES.vehicles.FORM_TITLE}
          subtitle={MESSAGES.vehicles.FORM_SUBTITLE}
          showBack
        />

        <Card style={styles.card}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>TYPE</Text>
          <View style={styles.typeRow}>
            {VEHICLE_TYPE_OPTIONS.map((item) => {
              const active = type === item;
              return (
                <Pressable
                  key={item}
                  onPress={() => setType(item)}
                  style={[
                    styles.typeBtn,
                    {
                      backgroundColor: active
                        ? theme.primary
                        : theme.buttonSecondary,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.typeText,
                      { color: active ? theme.onPrimary : theme.text },
                    ]}
                  >
                    {item === VEHICLE_TYPES.CAR
                      ? MESSAGES.vehicles.TYPE_CAR_LABEL
                      : MESSAGES.vehicles.TYPE_BIKE_OPTION}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.label, { color: theme.textSecondary }]}>MODEL NAME</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="e.g. Hyundai i20"
            placeholderTextColor={theme.textSecondary}
            style={[
              styles.input,
              {
                color: theme.text,
                backgroundColor: theme.buttonSecondary,
              },
            ]}
          />

          <Text style={[styles.label, { color: theme.textSecondary }]}>PLATE NUMBER</Text>
          <TextInput
            value={plate}
            onChangeText={setPlate}
            placeholder="e.g. KA-01-AB-1234"
            placeholderTextColor={theme.textSecondary}
            autoCapitalize="characters"
            style={[
              styles.input,
              {
                color: theme.text,
                backgroundColor: theme.buttonSecondary,
              },
            ]}
          />

          <View style={styles.twoCol}>
            <View style={styles.col}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>CATEGORY</Text>
              <TextInput
                value={category}
                onChangeText={setCategory}
                placeholder="Sedan"
                placeholderTextColor={theme.textSecondary}
                style={[
                  styles.input,
                  {
                    color: theme.text,
                    backgroundColor: theme.buttonSecondary,
                  },
                ]}
              />
            </View>
            <View style={styles.col}>
              <Text style={[styles.label, { color: theme.textSecondary }]}>COLOR</Text>
              <TextInput
                value={color}
                onChangeText={setColor}
                placeholder="White"
                placeholderTextColor={theme.textSecondary}
                style={[
                  styles.input,
                  {
                    color: theme.text,
                    backgroundColor: theme.buttonSecondary,
                  },
                ]}
              />
            </View>
          </View>

          <Text style={[styles.label, { color: theme.textSecondary }]}>
            DIMENSIONS (METERS)
          </Text>
          <View style={styles.threeCol}>
            <TextInput
              value={lengthM}
              onChangeText={setLengthM}
              keyboardType="decimal-pad"
              placeholder="L"
              placeholderTextColor={theme.textSecondary}
              style={[
                styles.input,
                styles.dimInput,
                { color: theme.text, backgroundColor: theme.buttonSecondary },
              ]}
            />
            <TextInput
              value={widthM}
              onChangeText={setWidthM}
              keyboardType="decimal-pad"
              placeholder="W"
              placeholderTextColor={theme.textSecondary}
              style={[
                styles.input,
                styles.dimInput,
                { color: theme.text, backgroundColor: theme.buttonSecondary },
              ]}
            />
            <TextInput
              value={heightM}
              onChangeText={setHeightM}
              keyboardType="decimal-pad"
              placeholder="H"
              placeholderTextColor={theme.textSecondary}
              style={[
                styles.input,
                styles.dimInput,
                { color: theme.text, backgroundColor: theme.buttonSecondary },
              ]}
            />
          </View>
        </Card>

        <AppButton
          label="Save Vehicle"
          tone="primary"
          onPress={handleSave}
          style={styles.saveBtn}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 32,
  },
  card: {
    marginTop: 12,
    gap: 10,
  },
  label: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 0.8,
    marginTop: 4,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  typeBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  typeText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 14,
  },
  input: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: Fonts.bodyMedium,
    fontSize: 14,
  },
  twoCol: {
    flexDirection: 'row',
    gap: 10,
  },
  col: {
    flex: 1,
    gap: 6,
  },
  threeCol: {
    flexDirection: 'row',
    gap: 8,
  },
  dimInput: {
    flex: 1,
    textAlign: 'center',
  },
  saveBtn: {
    marginTop: 18,
  },
});
