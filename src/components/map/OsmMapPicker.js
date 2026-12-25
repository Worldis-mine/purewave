import Ionicons from '@expo/vector-icons/Ionicons';
import * as Location from 'expo-location';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { useTheme } from '../../hooks/useTheme';
import {
  reverseGeocode,
  searchAddressQuery,
} from '../../services/geocodingService';
import { Button } from '../common';

const DEFAULT_COORDS = {
  latitude: 13.0213,
  longitude: 80.2231,
};

function buildLeafletHtml(lat, lon) {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <script>
    var map = L.map('map').setView([${lat}, ${lon}], 15);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap'
    }).addTo(map);
    var marker = L.marker([${lat}, ${lon}], { draggable: true }).addTo(map);

    function emit(ll) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'pin',
        latitude: ll.lat,
        longitude: ll.lng
      }));
    }

    marker.on('dragend', function () { emit(marker.getLatLng()); });
    map.on('click', function (e) {
      marker.setLatLng(e.latlng);
      emit(e.latlng);
    });

    window.movePureWavePin = function (nextLat, nextLon) {
      marker.setLatLng([nextLat, nextLon]);
      map.setView([nextLat, nextLon], 16, { animate: true });
    };
  </script>
</body>
</html>`;
}

export function OsmMapPicker({ visible, initialCoords, onClose, onConfirm }) {
  const { theme } = useTheme();
  const webViewRef = useRef(null);

  const startLat = initialCoords?.latitude || DEFAULT_COORDS.latitude;
  const startLon = initialCoords?.longitude || DEFAULT_COORDS.longitude;

  const [coords, setCoords] = useState({ latitude: startLat, longitude: startLon });
  const [resolved, setResolved] = useState(null);
  const [loadingGeo, setLoadingGeo] = useState(false);
  const [locating, setLocating] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [error, setError] = useState('');

  const html = useMemo(() => buildLeafletHtml(startLat, startLon), [startLat, startLon]);

  const resolvePin = async (lat, lon) => {
    setCoords({ latitude: lat, longitude: lon });
    setLoadingGeo(true);
    setError('');
    try {
      const addr = await reverseGeocode(lat, lon);
      setResolved(addr);
    } catch (err) {
      setResolved({
        line1: '',
        city: '',
        state: '',
        pincode: '',
        formatted: `${lat.toFixed(5)}, ${lon.toFixed(5)}`,
        latitude: lat,
        longitude: lon,
      });
      setError(err?.message || 'Unable to reverse-geocode this pin.');
    } finally {
      setLoadingGeo(false);
    }
  };

  useEffect(() => {
    if (!visible) return undefined;
    let active = true;
    reverseGeocode(startLat, startLon)
      .then((addr) => {
        if (!active) return;
        setCoords({ latitude: startLat, longitude: startLon });
        setResolved(addr);
        setError('');
        setLoadingGeo(false);
      })
      .catch((err) => {
        if (!active) return;
        setCoords({ latitude: startLat, longitude: startLon });
        setResolved({
          line1: '',
          city: '',
          state: '',
          pincode: '',
          formatted: `${startLat.toFixed(5)}, ${startLon.toFixed(5)}`,
          latitude: startLat,
          longitude: startLon,
        });
        setError(err?.message || 'Unable to reverse-geocode this pin.');
        setLoadingGeo(false);
      });
    return () => {
      active = false;
    };
  }, [visible, startLat, startLon]);

  const moveMapPin = (lat, lon) => {
    webViewRef.current?.injectJavaScript(
      `window.movePureWavePin && window.movePureWavePin(${lat}, ${lon}); true;`
    );
    resolvePin(lat, lon);
  };

  const handleUseGps = async () => {
    setLocating(true);
    setError('');
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Location permission denied. Tap the map manually to place your pin.');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      moveMapPin(pos.coords.latitude, pos.coords.longitude);
    } catch {
      setError('Could not fetch GPS location. Tap the map manually.');
    } finally {
      setLocating(false);
    }
  };

  const handleSearch = async () => {
    if (!query.trim()) return;
    setError('');
    const hits = await searchAddressQuery(query);
    setResults(hits);
    if (hits.length === 0) {
      setError('No matching locations found.');
    }
  };

  const handleWebMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'pin') {
        resolvePin(Number(data.latitude), Number(data.longitude));
      }
    } catch {
    }
  };

  const handleConfirm = () => {
    onConfirm(
      resolved || {
        line1: '',
        city: '',
        state: '',
        pincode: '',
        formatted: `${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)}`,
        latitude: coords.latitude,
        longitude: coords.longitude,
      }
    );
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView
        style={[styles.container, { backgroundColor: theme.colors.background }]}
        edges={['top', 'bottom', 'left', 'right']}
      >
        <View
          style={[
            styles.header,
            {
              backgroundColor: theme.colors.surface,
              borderBottomColor: theme.colors.border,
            },
          ]}
        >
          <View style={styles.headerText}>
            <Text style={[theme.typography.h3, { color: theme.colors.textPrimary }]}>
              Pick Delivery Location
            </Text>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              Tap map or drag pin · OpenStreetMap
            </Text>
          </View>
          <Pressable onPress={onClose} hitSlop={10} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={theme.colors.textPrimary} />
          </Pressable>
        </View>

        <View
          style={[
            styles.searchWrap,
            {
              backgroundColor: theme.colors.surface,
              borderBottomColor: theme.colors.border,
            },
          ]}
        >
          <View
            style={[
              styles.searchRow,
              {
                backgroundColor: theme.colors.inputBackground,
                borderColor: theme.colors.border,
              },
            ]}
          >
            <Ionicons name="search-outline" size={18} color={theme.colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
              placeholder="Search area, street, or pincode..."
              placeholderTextColor={theme.colors.textMuted}
              style={[styles.searchInput, { color: theme.colors.textPrimary }]}
            />
            <Pressable onPress={handleSearch} hitSlop={8}>
              <Text style={{ color: theme.colors.primary, fontWeight: '700', fontSize: 13 }}>
                Find
              </Text>
            </Pressable>
          </View>

          {results.length > 0 ? (
            <View
              style={[
                styles.resultsBox,
                {
                  backgroundColor: theme.colors.surface,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              {results.map((r) => (
                <Pressable
                  key={r.id}
                  onPress={() => {
                    setResults([]);
                    setQuery(r.label.split(',')[0]);
                    moveMapPin(r.latitude, r.longitude);
                  }}
                  style={[
                    styles.resultRow,
                    { borderBottomColor: theme.colors.border },
                  ]}
                >
                  <Ionicons
                    name="location-outline"
                    size={16}
                    color={theme.colors.primary}
                  />
                  <Text
                    style={[
                      theme.typography.caption,
                      { color: theme.colors.textPrimary, flex: 1 },
                    ]}
                    numberOfLines={2}
                  >
                    {r.label}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null}
        </View>

        <View style={styles.mapWrap}>
          <WebView
            ref={webViewRef}
            originWhitelist={['*']}
            source={{ html }}
            onMessage={handleWebMessage}
            javaScriptEnabled
            domStorageEnabled
          />
          <Pressable
            onPress={handleUseGps}
            disabled={locating}
            style={[
              styles.gpsBtn,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
              },
              theme.shadows.elevated,
            ]}
          >
            {locating ? (
              <ActivityIndicator size="small" color={theme.colors.primary} />
            ) : (
              <Ionicons name="locate" size={20} color={theme.colors.primary} />
            )}
          </Pressable>
        </View>

        <View
          style={[
            styles.footer,
            {
              backgroundColor: theme.colors.surface,
              borderTopColor: theme.colors.border,
            },
          ]}
        >
          {error ? (
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.danger, marginBottom: 6 },
              ]}
            >
              {error}
            </Text>
          ) : null}
          <View style={styles.addrPreview}>
            <Ionicons name="location" size={18} color={theme.colors.primary} />
            <View style={styles.addrText}>
              <Text
                style={[
                  theme.typography.bodySmallMedium,
                  { color: theme.colors.textPrimary },
                ]}
                numberOfLines={2}
              >
                {loadingGeo
                  ? 'Resolving address...'
                  : resolved?.formatted || 'Tap on map to pick location'}
              </Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                {coords.latitude.toFixed(5)}, {coords.longitude.toFixed(5)}
                {resolved?.pincode ? ` · PIN ${resolved.pincode}` : ''}
              </Text>
            </View>
          </View>
          <Button
            title="Confirm Delivery Location"
            onPress={handleConfirm}
            disabled={loadingGeo}
            leftIcon="checkmark-circle-outline"
            fullWidth
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerText: { flex: 1 },
  closeBtn: { padding: 4 },
  searchWrap: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    zIndex: 10,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: { flex: 1, fontSize: 14 },
  resultsBox: {
    marginTop: 6,
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderBottomWidth: 1,
  },
  mapWrap: {
    flex: 1,
    position: 'relative',
  },
  gpsBtn: {
    position: 'absolute',
    right: 14,
    bottom: 14,
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    padding: 16,
    borderTopWidth: 1,
    gap: 12,
  },
  addrPreview: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  addrText: { flex: 1 },
});
