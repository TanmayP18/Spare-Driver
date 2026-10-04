import React, { useState } from 'react';
import { View, StyleSheet, ScrollView, SafeAreaView, Text, TouchableOpacity, Platform } from 'react-native';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { theme } from '../../theme';
import { FormInput } from '../../components/FormInput';
import { PrimaryButton } from '../../components/PrimaryButton';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const formatDateDisplay = (d: Date) => {
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
};

const formatTimeDisplay = (d: Date) => {
  let hours = d.getHours();
  const minutes = d.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12; // the hour '0' should be '12'
  const minutesStr = minutes < 10 ? '0' + minutes : minutes;
  return `${hours}:${minutesStr} ${ampm}`;
};

export const TripRequirements = ({ route, navigation }: any) => {
  const [date, setDate] = useState<Date | null>(null);
  const [time, setTime] = useState<Date | null>(null);
  const [duration, setDuration] = useState('');
  const [location, setLocation] = useState('');

  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);

  const [errors, setErrors] = useState<any>({});

  const onDateChange = (event: DateTimePickerEvent, selectedDate?: Date) => {
    const currentDate = selectedDate || date;
    setShowDatePicker(Platform.OS === 'ios');
    if (currentDate) {
      setDate(currentDate);
      // Clear specific error if fixed
      if (errors.date) setErrors({ ...errors, date: null });
    }
  };

  const onTimeChange = (event: DateTimePickerEvent, selectedTime?: Date) => {
    const currentTime = selectedTime || time;
    setShowTimePicker(Platform.OS === 'ios');
    if (currentTime) {
      setTime(currentTime);
      if (errors.time) setErrors({ ...errors, time: null });
    }
  };

  const handleSearch = () => {
    let newErrors: any = {};
    
    // Date Validation
    if (!date) {
      newErrors.date = 'Please select a date';
    } else {
      const today = new Date();
      today.setHours(0, 0, 0, 0); // Midnight today
      const selected = new Date(date);
      selected.setHours(0, 0, 0, 0);
      if (selected < today) {
        newErrors.date = 'Booking date cannot be in the past';
      }
    }

    // Time Validation
    if (!time) {
      newErrors.time = 'Please select a start time';
    }

    // Duration Validation
    const durNum = parseInt(duration, 10);
    if (!duration) {
      newErrors.duration = 'Duration is required';
    } else if (isNaN(durNum) || durNum <= 0) {
      newErrors.duration = 'Enter a valid number greater than 0';
    } else if (durNum > 24) {
      newErrors.duration = 'Duration cannot exceed 24 hours';
    }

    // Location Validation
    if (!location.trim()) {
      newErrors.location = 'Pickup location is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    
    setErrors({});
    
    // Pass strictly formatted data to next screen
    const searchParams = {
      date: formatDateDisplay(date!),
      time: formatTimeDisplay(time!),
      duration: durNum.toString(),
      location: location.trim()
    };

    if (route.params?.preselectedDriver) {
      navigation.navigate('BookingReview', {
        driver: route.params.preselectedDriver,
        searchParams
      });
    } else {
      navigation.navigate('AvailableDrivers', { searchParams });
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Where to?</Text>
        <Text style={styles.subtitle}>Enter your trip details to find available drivers.</Text>

        {/* DATE PICKER */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Date</Text>
          <TouchableOpacity 
            style={[styles.touchableInput, errors.date && styles.inputError]} 
            onPress={() => setShowDatePicker(true)}
            activeOpacity={0.7}
          >
            <Text style={[styles.touchableText, !date && styles.placeholderText]}>
              {date ? formatDateDisplay(date) : "Select date"}
            </Text>
          </TouchableOpacity>
          {errors.date ? <Text style={styles.errorText}>{errors.date}</Text> : null}
        </View>

        {showDatePicker && (
          <DateTimePicker
            value={date || new Date()}
            mode="date"
            display="default"
            onChange={onDateChange}
            minimumDate={new Date()}
          />
        )}

        {/* TIME PICKER */}
        <View style={styles.inputContainer}>
          <Text style={styles.label}>Start Time</Text>
          <TouchableOpacity 
            style={[styles.touchableInput, errors.time && styles.inputError]} 
            onPress={() => setShowTimePicker(true)}
            activeOpacity={0.7}
          >
            <Text style={[styles.touchableText, !time && styles.placeholderText]}>
              {time ? formatTimeDisplay(time) : "Select time"}
            </Text>
          </TouchableOpacity>
          {errors.time ? <Text style={styles.errorText}>{errors.time}</Text> : null}
        </View>

        {showTimePicker && (
          <DateTimePicker
            value={time || new Date()}
            mode="time"
            display="default"
            onChange={onTimeChange}
          />
        )}

        <FormInput 
          label="Duration (Hours)" 
          placeholder="e.g. 4"
          keyboardType="numeric"
          value={duration}
          onChangeText={(val) => {
            setDuration(val);
            if (errors.duration) setErrors({ ...errors, duration: null });
          }}
          error={errors.duration}
        />
        
        <FormInput 
          label="Pickup Location" 
          placeholder="Enter area or address"
          value={location}
          onChangeText={(val) => {
            setLocation(val);
            if (errors.location) setErrors({ ...errors, location: null });
          }}
          error={errors.location}
        />

        <View style={styles.footer}>
          <PrimaryButton title="Find Drivers" onPress={handleSearch} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: theme.colors.background },
  content: { padding: theme.spacing.md },
  title: { fontSize: theme.typography.h1.fontSize, fontWeight: '700', color: theme.colors.textPrimary, marginBottom: theme.spacing.xs },
  subtitle: { fontSize: theme.typography.body.fontSize, color: theme.colors.textSecondary, marginBottom: theme.spacing.xl },
  inputContainer: { marginBottom: theme.spacing.md },
  label: { fontSize: theme.typography.caption.fontSize as number, color: theme.colors.textSecondary, marginBottom: theme.spacing.xs, fontWeight: '500' },
  touchableInput: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.standard,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: 14,
    backgroundColor: theme.colors.surface,
  },
  touchableText: { fontSize: theme.typography.body.fontSize as number, color: theme.colors.textPrimary },
  placeholderText: { color: theme.colors.textSecondary },
  inputError: { borderColor: theme.colors.danger },
  errorText: { color: theme.colors.danger, fontSize: 12, marginTop: theme.spacing.xs },
  footer: { marginTop: theme.spacing.lg }
});
