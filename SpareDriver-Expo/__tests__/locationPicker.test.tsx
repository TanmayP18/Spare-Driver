import React from 'react';
import renderer, { act } from 'react-test-renderer';
import { LocationPicker } from '../src/components/LocationPicker';
import { TripLocation } from '../src/types';
import { DeviceLocationService } from '../src/services/deviceLocationService';

// Mock language and theme contexts
jest.mock('../src/context/ThemeContext', () => ({
  useAppTheme: () => ({
    colors: {
      textPrimary: '#000000',
      textSecondary: '#666666',
      border: '#CCCCCC',
      surface: '#FFFFFF',
      surfaceVariant: '#F0F0F0',
      primary: '#007AFF',
      danger: '#FF3B30',
    },
    isDark: false,
  }),
}));

jest.mock('../src/context/LanguageContext', () => {
  const { translations } = require('../src/i18n/translations');
  return {
    useLanguage: () => ({
      language: 'en',
      t: (key: string) => translations[key]?.en || key,
    }),
  };
});

jest.mock('../src/services/placesService', () => ({
  PlacesService: {
    isConfigured: () => false,
    newSessionToken: () => 'token-123',
    autocomplete: jest.fn().mockResolvedValue([]),
    getPlaceLocation: jest.fn(),
  },
  MIN_QUERY_LENGTH: 3,
  PlacesError: class PlacesError extends Error {},
}));

jest.mock('../src/services/deviceLocationService', () => ({
  DeviceLocationService: {
    getCurrentPosition: jest.fn().mockResolvedValue({
      permissionGranted: true,
      location: {
        address: 'MG Road, Camp, Pune',
        area: 'Camp',
        lat: 18.5167,
        lng: 73.8562,
        source: 'device',
      },
    }),
  },
}));

// The map modal pulls in react-native-maps (native); stub it out for unit tests.
jest.mock('../src/components/MapLocationPickerModal', () => ({
  MapLocationPickerModal: () => null,
}));

const collectText = (root: any) =>
  root
    .findAllByType('Text')
    .map((n: any) => [].concat(n.props.children).join(''))
    .join(' ');

describe('LocationPicker Component', () => {
  it('renders in manual mode when Places is not configured and keeps inputs visible during typing', () => {
    let capturedValue: TripLocation | undefined = undefined;
    const handleChange = jest.fn((loc) => {
      capturedValue = loc;
    });

    let component: any;
    act(() => {
      component = renderer.create(
        <LocationPicker
          label="Pickup Location"
          value={capturedValue}
          onChange={handleChange}
        />
      );
    });

    const textNodes = component.root.findAllByType('Text');
    const allText = textNodes.map((n: any) => [].concat(n.props.children).join('')).join(' ');
    expect(allText).toContain('Use Current Location');

    const inputs = component.root.findAllByType('TextInput');
    expect(inputs.length).toBeGreaterThanOrEqual(2);

    act(() => {
      inputs[0].props.onChangeText('Kothrud');
    });

    expect(handleChange).toHaveBeenCalledWith(
      expect.objectContaining({
        area: 'Kothrud',
        source: 'manual',
      })
    );
  });

  it('triggers device GPS location when Use Current Location is pressed', async () => {
    let capturedValue: TripLocation | undefined = undefined;
    const handleChange = jest.fn((loc) => {
      capturedValue = loc;
    });

    let component: any;
    act(() => {
      component = renderer.create(
        <LocationPicker
          label="Operating Base"
          value={capturedValue}
          onChange={handleChange}
        />
      );
    });

    // Find any node with an onPress prop whose children text contains "Use Current Location"
    const pressables = component.root.findAll((node: any) => typeof node.props.onPress === 'function');
    const gpsButton = pressables.find((node: any) => {
      const texts = node.findAllByType('Text');
      const combined = texts.map((x: any) => [].concat(x.props.children).join('')).join(' ');
      return combined.includes('Use Current Location');
    });

    expect(gpsButton).toBeDefined();

    await act(async () => {
      await gpsButton!.props.onPress();
    });

    expect(DeviceLocationService.getCurrentPosition).toHaveBeenCalled();
    expect(handleChange).toHaveBeenCalledWith(
      expect.objectContaining({
        address: 'MG Road, Camp, Pune',
        area: 'Camp',
        lat: 18.5167,
        lng: 73.8562,
        source: 'device',
      })
    );
  });

  it('displays selected summary card when location is set via GPS and clears on Change Location', () => {
    const initialGpsValue: TripLocation = {
      address: 'Shivaji Nagar, Pune',
      area: 'Shivaji Nagar',
      lat: 18.5304,
      lng: 73.8446,
      source: 'device',
    };

    const handleChange = jest.fn();

    let component: any;
    act(() => {
      component = renderer.create(
        <LocationPicker
          label="Pickup Location"
          value={initialGpsValue}
          onChange={handleChange}
        />
      );
    });

    const textNodes = component.root.findAllByType('Text');
    const allText = textNodes.map((n: any) => [].concat(n.props.children).join('')).join(' ');
    expect(allText).toContain('Shivaji Nagar, Pune');

    const pressables = component.root.findAll((node: any) => typeof node.props.onPress === 'function');
    const { translations } = require('../src/i18n/translations');
    const changeBtn = pressables.find((node: any) => {
      const texts = node.findAllByType('Text');
      const combined = texts.map((x: any) => [].concat(x.props.children).join('')).join(' ');
      return combined.includes(translations.changeLocation.en);
    });

    expect(changeBtn).toBeDefined();
    act(() => {
      changeBtn!.props.onPress();
    });

    expect(handleChange).toHaveBeenCalledWith(undefined);
  });

  it('shows both Use Current Location and Choose on Map by default', () => {
    let component: any;
    act(() => {
      component = renderer.create(<LocationPicker label="Pickup Location" onChange={jest.fn()} />);
    });

    const allText = collectText(component.root);
    expect(allText).toContain('Use Current Location');
    expect(allText).toContain('Choose on Map');
  });

  it('hides Use Current Location when allowCurrentLocation is false but keeps Choose on Map', () => {
    let component: any;
    act(() => {
      component = renderer.create(
        <LocationPicker label="Destination" onChange={jest.fn()} allowCurrentLocation={false} allowMapPicker />
      );
    });

    const allText = collectText(component.root);
    expect(allText).not.toContain('Use Current Location');
    expect(allText).toContain('Choose on Map');

    const pressables = component.root.findAll((node: any) => typeof node.props.onPress === 'function');
    const gpsButton = pressables.find((node: any) => {
      const label = node.props.accessibilityLabel;
      return label === 'Use Current Location';
    });
    expect(gpsButton).toBeUndefined();
  });
});
