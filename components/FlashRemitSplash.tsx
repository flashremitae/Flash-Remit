import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';

export default function FlashRemitSplash() {
  const spin = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(0.88)).current;
  const fade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, { toValue: 1, duration: 450, useNativeDriver: true }),
      Animated.loop(Animated.timing(spin, {
        toValue: 1, duration: 5200, easing: Easing.linear, useNativeDriver: true,
      })),
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.04, duration: 1250, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 850, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    ]).start();
  }, [fade, pulse, spin]);

  const rotation = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <View style={styles.screen}>
      <Animated.View style={[styles.content, { opacity: fade, transform: [{ scale: pulse }] }]}>
        <View style={styles.globeWrap}>
          <View style={styles.glow} />
          <View style={styles.globe}>
            <View style={styles.longitude} />
            <View style={styles.latitude} />
            <View style={styles.latitudeLower} />
            <View style={styles.continentOne} />
            <View style={styles.continentTwo} />
            <View style={styles.nodeOne} />
            <View style={styles.nodeTwo} />
            <View style={styles.nodeThree} />
          </View>
          <Animated.View style={[styles.orbit, { transform: [{ rotate: rotation }] }]}>
            <View style={styles.orbitDot} />
          </Animated.View>
          <View style={styles.flashBolt}><Text style={styles.boltText}>ϟ</Text></View>
        </View>
        <Text style={styles.brand}>FLASH <Text style={styles.brandGold}>REMIT</Text></Text>
        <Text style={styles.tagline}>THE WORLD IN MOTION</Text>
        <View style={styles.connectionRow}>
          <View style={styles.connectionDot} />
          <Text style={styles.connectionText}>CONNECTING YOU WORLDWIDE</Text>
          <View style={styles.connectionDot} />
        </View>
      </Animated.View>
      <Text style={styles.footer}>FAST  •  SIMPLE  •  GLOBAL</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#061638', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  content: { alignItems: 'center', justifyContent: 'center' },
  globeWrap: { width: 224, height: 224, alignItems: 'center', justifyContent: 'center', marginBottom: 30 },
  glow: { position: 'absolute', width: 205, height: 205, borderRadius: 110, backgroundColor: '#0B55A8', opacity: 0.22 },
  globe: { width: 154, height: 154, borderRadius: 80, borderWidth: 2, borderColor: '#48B8FF', backgroundColor: '#0A3972', overflow: 'hidden', alignItems: 'center', justifyContent: 'center', shadowColor: '#38AFFF', shadowOpacity: 0.8, shadowRadius: 24, elevation: 12 },
  longitude: { position: 'absolute', width: 66, height: 150, borderRadius: 50, borderWidth: 1.5, borderColor: '#65C9FF', opacity: 0.65 },
  latitude: { position: 'absolute', width: 150, height: 54, borderRadius: 50, borderWidth: 1.5, borderColor: '#65C9FF', opacity: 0.65 },
  latitudeLower: { position: 'absolute', width: 150, height: 105, borderRadius: 60, borderWidth: 1, borderColor: '#65C9FF', opacity: 0.35 },
  continentOne: { position: 'absolute', width: 38, height: 25, top: 38, left: 34, borderRadius: 18, backgroundColor: '#2D9FE8', opacity: 0.65, transform: [{ rotate: '-25deg' }] },
  continentTwo: { position: 'absolute', width: 27, height: 39, bottom: 28, right: 35, borderRadius: 16, backgroundColor: '#2D9FE8', opacity: 0.55, transform: [{ rotate: '25deg' }] },
  nodeOne: { position: 'absolute', width: 7, height: 7, borderRadius: 4, top: 30, right: 44, backgroundColor: '#FFD15C' },
  nodeTwo: { position: 'absolute', width: 6, height: 6, borderRadius: 3, bottom: 40, left: 30, backgroundColor: '#FFD15C' },
  nodeThree: { position: 'absolute', width: 5, height: 5, borderRadius: 3, top: 76, right: 23, backgroundColor: '#FFFFFF' },
  orbit: { position: 'absolute', width: 215, height: 104, borderWidth: 1.5, borderColor: '#F7B934', borderRadius: 120, alignItems: 'flex-start', justifyContent: 'center' },
  orbitDot: { width: 11, height: 11, borderRadius: 6, backgroundColor: '#FFD15C', marginLeft: -5, shadowColor: '#FFD15C', shadowOpacity: 1, shadowRadius: 9, elevation: 5 },
  flashBolt: { position: 'absolute', width: 54, height: 66, borderRadius: 18, backgroundColor: '#F7B934', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFE6A0', shadowColor: '#FFB51B', shadowOpacity: 0.8, shadowRadius: 15, elevation: 8 },
  boltText: { color: '#08204A', fontSize: 48, fontWeight: '900', lineHeight: 54 },
  brand: { color: '#FFFFFF', fontSize: 31, fontWeight: '900', letterSpacing: 2.2 },
  brandGold: { color: '#FFC247' },
  tagline: { color: '#83CFFF', fontSize: 11, fontWeight: '800', letterSpacing: 3.1, marginTop: 10 },
  connectionRow: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 30 },
  connectionDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#FFC247' },
  connectionText: { color: '#AFC9E8', fontSize: 9, fontWeight: '700', letterSpacing: 1.5 },
  footer: { position: 'absolute', bottom: 42, color: '#7895BB', fontSize: 9, fontWeight: '700', letterSpacing: 2.2 },
});
