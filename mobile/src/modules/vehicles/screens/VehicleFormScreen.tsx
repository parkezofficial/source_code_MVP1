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
import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useParkezStore } from '@/store/useParkezStore';
import type { VehicleType } from '@/types/domain';

export function VehicleFormScreen() {
  const router = useRouter();
  const theme = useTheme();
  const addVehicle = useParkezStore((s) => s.addVehicle);

  const [type, setType] = useState<VehicleType>('car');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Hatchback');
  const [plate, setPlate] = useState('');
  const [color, setColor] = useState('');
  const [lengthM, setLengthM] = useState('4.2');
  const [widthM, setWidthM] = useState('1.8');
  const [heightM, setHeightM] = useState('1.5');

  const handleSave = () => {
    if (!name.trim() || !plate.trim()) {
      Alert.alert('Missing details', 'Please enter vehicle name and plate number.');
      return;
    }

    addVehicle({
      id: `veh-${Date.now()}`,
      name: name.trim(),
      type,
      category: category.trim() || (type === 'car' ? 'Sedan' : 'Standard'),
      plate: plate.trim().toUpperCase(),
      color: color.trim() || 'Silver',
      lengthM: Number.parseFloat(lengthM) || 4.2,
      widthM: Number.parseFloat(widthM) || 1.8,
      heightM: Number.parseFloat(heightM) || 1.5,
      primary: true,
    });

    router.back();
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <ScreenHeader
          title="Add Vehicle"
          subtitle="Dimensions power Smart Vehicle Fit checks"
          showBack
        />

        <Card style={styles.card}>
          <Text style={[styles.label, { color: theme.textSecondary }]}>TYPE</Text>
          <View style={styles.typeRow}>
            {(['car', 'bike'] as const).map((item) => {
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
                      { color: active ? '#040404' : theme.text },
                    ]}
                  >
                    {item === 'car' ? 'Car' : 'Bike / Scooter'}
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
