import Ionicons from '@expo/vector-icons/Ionicons';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProductImage } from './ProductImage';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const MIN_SCALE = 1;
const MAX_SCALE = 4;

function getTouchDistance(touches) {
  if (!touches || touches.length < 2) {
    return 0;
  }
  const dx = touches[0].pageX - touches[1].pageX;
  const dy = touches[0].pageY - touches[1].pageY;
  return Math.sqrt(dx * dx + dy * dy);
}

export function ImageLightbox({ visible, product, onClose }) {
  const [scaleAnim] = useState(() => new Animated.Value(1));
  const [translateX] = useState(() => new Animated.Value(0));
  const [translateY] = useState(() => new Animated.Value(0));

  const currentScale = useRef(1);
  const offset = useRef({ x: 0, y: 0 });
  const pinchStartDist = useRef(0);
  const pinchStartScale = useRef(1);
  const lastTapRef = useRef(0);

  const [displayZoom, setDisplayZoom] = useState(1);
  const [panHandlers, setPanHandlers] = useState({});

  const applyScale = useCallback(
    (nextScale, animate = true) => {
      const clamped = Math.max(MIN_SCALE, Math.min(MAX_SCALE, nextScale));
      currentScale.current = clamped;
      setDisplayZoom(Number(clamped.toFixed(1)));

      if (clamped <= 1.02) {
        offset.current = { x: 0, y: 0 };
      }

      if (animate) {
        Animated.parallel([
          Animated.spring(scaleAnim, { toValue: clamped, useNativeDriver: true }),
          ...(clamped <= 1.02
            ? [
                Animated.spring(translateX, { toValue: 0, useNativeDriver: true }),
                Animated.spring(translateY, { toValue: 0, useNativeDriver: true }),
              ]
            : []),
        ]).start();
      } else {
        scaleAnim.setValue(clamped);
        if (clamped <= 1.02) {
          translateX.setValue(0);
          translateY.setValue(0);
        }
      }
    },
    [scaleAnim, translateX, translateY]
  );

  const resetZoom = useCallback(() => applyScale(1, true), [applyScale]);

  useEffect(() => {
    const responder = PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gs) =>
        Math.abs(gs.dx) > 4 || Math.abs(gs.dy) > 4 || gs.numberActiveTouches >= 2,
      onPanResponderGrant: (evt) => {
        const touches = evt.nativeEvent.touches || [];
        if (touches.length >= 2) {
          pinchStartDist.current = getTouchDistance(touches);
          pinchStartScale.current = currentScale.current;
        } else {
          const now = Date.now();
          if (now - lastTapRef.current < 260) {
            applyScale(currentScale.current > 1.3 ? 1 : 2.5, true);
            lastTapRef.current = 0;
          } else {
            lastTapRef.current = now;
          }
        }
      },
      onPanResponderMove: (evt, gs) => {
        const touches = evt.nativeEvent.touches || [];
        if (touches.length >= 2) {
          const dist = getTouchDistance(touches);
          if (pinchStartDist.current > 0) {
            const factor = dist / pinchStartDist.current;
            applyScale(pinchStartScale.current * factor, false);
          } else {
            pinchStartDist.current = dist;
            pinchStartScale.current = currentScale.current;
          }
          return;
        }
        if (currentScale.current > 1.05) {
          const maxX = ((currentScale.current - 1) * SCREEN_WIDTH) / 2;
          const maxY = ((currentScale.current - 1) * (SCREEN_HEIGHT * 0.55)) / 2;
          const nextX = Math.max(-maxX, Math.min(maxX, offset.current.x + gs.dx));
          const nextY = Math.max(-maxY, Math.min(maxY, offset.current.y + gs.dy));
          translateX.setValue(nextX);
          translateY.setValue(nextY);
        }
      },
      onPanResponderRelease: (_, gs) => {
        pinchStartDist.current = 0;
        if (currentScale.current > 1.05) {
          const maxX = ((currentScale.current - 1) * SCREEN_WIDTH) / 2;
          const maxY = ((currentScale.current - 1) * (SCREEN_HEIGHT * 0.55)) / 2;
          offset.current = {
            x: Math.max(-maxX, Math.min(maxX, offset.current.x + gs.dx)),
            y: Math.max(-maxY, Math.min(maxY, offset.current.y + gs.dy)),
          };
        } else {
          offset.current = { x: 0, y: 0 };
        }
      },
    });
    setPanHandlers(responder.panHandlers);
  }, [applyScale, translateX, translateY]);

  const handleClose = () => {
    resetZoom();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
      statusBarTranslucent
    >
      <SafeAreaView style={styles.backdrop} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.topBar}>
          <View style={styles.titleWrap}>
            <Text style={styles.title} numberOfLines={1}>
              {product?.name || 'Product Preview'}
            </Text>
            <Text style={styles.subtitle}>
              Pinch, double-tap, or use controls · {Math.round(displayZoom * 100)}%
            </Text>
          </View>
          <Pressable
            onPress={handleClose}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Close image preview"
            style={styles.iconBtn}
          >
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </Pressable>
        </View>

        <View style={styles.stage} {...panHandlers}>
          <Animated.View
            style={[
              styles.imageFrame,
              {
                transform: [{ translateX }, { translateY }, { scale: scaleAnim }],
              },
            ]}
          >
            <ProductImage
              product={product}
              style={styles.fullImage}
              contentFit="contain"
              showBackground
            />
          </Animated.View>
        </View>

        <View style={styles.controls}>
          <Pressable
            onPress={() => applyScale(currentScale.current - 0.5, true)}
            style={styles.controlBtn}
          >
            <Ionicons name="remove" size={20} color="#FFFFFF" />
          </Pressable>
          <Pressable onPress={resetZoom} style={styles.resetBtn}>
            <Text style={styles.resetLabel}>Reset ({displayZoom.toFixed(1)}x)</Text>
          </Pressable>
          <Pressable
            onPress={() => applyScale(currentScale.current + 0.5, true)}
            style={styles.controlBtn}
          >
            <Ionicons name="add" size={20} color="#FFFFFF" />
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 14, 24, 0.96)',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  subtitle: {
    color: 'rgba(255,255,255,0.68)',
    fontSize: 12,
    marginTop: 2,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  imageFrame: {
    width: SCREEN_WIDTH - 24,
    height: SCREEN_WIDTH - 24,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#F8FBFE',
  },
  fullImage: {
    width: '100%',
    height: '100%',
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingVertical: 18,
  },
  controlBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetBtn: {
    paddingHorizontal: 18,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetLabel: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});
