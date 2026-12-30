import React from 'react';
import { Linking, Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const EMERGENCY_NUMBERS = {
  nationalPolice: '112',
  localPolice: '100',
  support: ['+918884557768', '+918884555775', '+919986977768'],
};

const EmergencySosModal = ({ visible, onClose }: { visible: boolean; onClose: () => void }) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <View style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.headerLabel}>EMERGENCY SOS</Text>
          <Text style={styles.title}>Emergency Assistance</Text>
          <Text style={styles.subtitle}>If you are in immediate danger, tap a number below.</Text>
        </View>

        <View style={styles.body}>
          <Text style={styles.sectionTitle}>Official 24x7 Helpline</Text>
          <View style={styles.row}>
            <TouchableOpacity style={styles.primaryButton} onPress={() => Linking.openURL('tel:112')}>
              <Text style={styles.buttonText}>Call 112</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.darkButton} onPress={() => Linking.openURL('tel:100')}>
              <Text style={styles.buttonText}>Call 100</Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.sectionTitle, { marginTop: 18 }]}>DriveMate Emergency Team</Text>
          {EMERGENCY_NUMBERS.support.map(number => (
            <TouchableOpacity
              key={number}
              style={styles.supportButton}
              onPress={() => Linking.openURL(`tel:${number}`)}
            >
              <Text style={styles.buttonText}>Emergency {number.replace('+91', '')}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
          <Text style={styles.closeText}>Close</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,.72)', justifyContent: 'center', padding: 18 },
  card: { backgroundColor: '#fff', borderRadius: 20, overflow: 'hidden' },
  header: { backgroundColor: '#b91c1c', padding: 20 },
  headerLabel: { color: '#fff', fontSize: 11, fontWeight: '900', letterSpacing: 1 },
  title: { color: '#fff', fontSize: 22, fontWeight: '900', marginTop: 5 },
  subtitle: { color: '#fecaca', fontSize: 12, marginTop: 6, lineHeight: 18 },
  body: { padding: 20 },
  sectionTitle: { color: '#111827', fontSize: 13, fontWeight: '800', marginBottom: 10 },
  row: { flexDirection: 'row', gap: 10 },
  primaryButton: { flex: 1, backgroundColor: '#dc2626', borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  darkButton: { flex: 1, backgroundColor: '#111827', borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  supportButton: { backgroundColor: '#2563eb', borderRadius: 12, paddingVertical: 12, alignItems: 'center', marginBottom: 8 },
  buttonText: { color: '#fff', fontWeight: '800', fontSize: 13 },
  closeButton: { backgroundColor: '#e5e7eb', marginHorizontal: 20, marginBottom: 20, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  closeText: { color: '#374151', fontWeight: '800' },
});

export default EmergencySosModal;
