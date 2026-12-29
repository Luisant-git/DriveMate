import React, { useEffect, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, TextInput,
  ActivityIndicator, Alert, Image, ScrollView, Linking, Modal,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import CustomAlert from '../components/CustomAlert';
import LanguageSelector from '../components/LanguageSelector';
import { useLanguage } from '../context/LanguageContext';
import { updateProfile, deleteAccount } from '../api/authApi';
import { uploadFile } from '../api/uploadApi';
import { useAuth } from '../context/AuthContext';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const LANGUAGES = [
  'Tamil',
  'Telugu',
  'Kannada',
  'Malayalam',
  'Hindi',
  'English',
  'Marathi',
  'Bengali',
  'Gujarati',
  'Odia',
  'Punjabi',
  'Urdu',
];

const ProfileScreen = ({ profile, navigation, onProfileUpdate }: any) => {
  const { logout } = useAuth();
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deleteVisible, setDeleteVisible] = useState(false);
  const [idProofPreviewVisible, setIdProofPreviewVisible] = useState(false);
  const [alert, setAlert] = useState({
    visible: false, title: '', message: '', type: 'error' as 'success' | 'error' | 'warning' | 'info',
  });

  const showAlert = (title: string, message: string, type: 'success' | 'error' | 'warning' | 'info' = 'error') =>
    setAlert({ visible: true, title, message, type });

  const [form, setForm] = useState({
    name: '',
    phone: '',
    alternateMobile: '',
    whatsappNumber: '',
    phoneSameAsWhatsapp: true,
    address: '',
    idProof: '',
    languagesKnown: [] as string[],
  });
  const [fileName, setFileName] = useState('');

  useEffect(() => {
    if (profile) {
      const phone = profile.phone || '';
      const whatsapp = profile.whatsappNumber || '';
      setForm({
        name: profile.name || '',
        phone,
        alternateMobile: profile.alternateMobile || '',
        whatsappNumber: whatsapp,
        phoneSameAsWhatsapp: !whatsapp || whatsapp === phone,
        address: profile.address || '',
        idProof: profile.idProof || '',
        languagesKnown: Array.isArray(profile.languagesKnown) ? profile.languagesKnown : [],
      });
    }
  }, [profile]);

  const toggleLanguage = (lang: string) => {
    setForm(prev => ({
      ...prev,
      languagesKnown: prev.languagesKnown.includes(lang)
        ? prev.languagesKnown.filter(l => l !== lang)
        : [...prev.languagesKnown, lang],
    }));
  };

  const handleUploadChoice = () => {
    Alert.alert('Upload ID Proof', 'Choose an option', [
      { text: 'Take Photo', onPress: handleTakePhoto },
      { text: 'Choose File', onPress: handlePickFile },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handlePickFile = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: ['image/*', 'application/pdf'] });
    if (!result.canceled) {
      const file = result.assets[0];
      if (file.size && file.size > 5 * 1024 * 1024) {
        showAlert('File too large', 'Maximum file size is 5MB.', 'warning');
        return;
      }
      await doUpload(file);
    }
  };

  const handleTakePhoto = async () => {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) { showAlert('Permission Required', 'Camera access is needed.', 'warning'); return; }
    const result = await ImagePicker.launchCameraAsync({ allowsEditing: true, quality: 0.7 });
    if (!result.canceled) {
      const asset = result.assets[0];
      await doUpload({
        uri: asset.uri,
        name: asset.fileName || 'photo.jpg',
        mimeType: asset.mimeType || 'image/jpeg',
        size: asset.fileSize,
      });
    }
  };

  const doUpload = async (file: any) => {
    try {
      setLoading(true);
      const res = await uploadFile(file);
      if (res?.url || res?.fileId) {
        setForm(prev => ({ ...prev, idProof: res.url || res.fileId }));
        setFileName(file.name || 'Uploaded file');
      } else {
        showAlert('Error', 'Upload failed. Please try again.');
      }
    } catch {
      showAlert('Error', 'File upload failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!form.name.trim()) { showAlert('Required', 'Name is required.', 'warning'); return; }
    try {
      setLoading(true);
      const payload = {
        name: form.name.trim(),
        phone: form.phone,
        alternateMobile: form.alternateMobile,
        whatsappNumber: form.phoneSameAsWhatsapp ? form.phone : form.whatsappNumber,
        address: form.address.trim(),
        idProof: form.idProof,
        languagesKnown: form.languagesKnown,
      };
      const res = await updateProfile(payload);
      if (res.success) {
        if (onProfileUpdate) await onProfileUpdate();
        showAlert('Success', 'Profile updated successfully.', 'success');
        setIsEditing(false);
      } else {
        showAlert('Error', res.message || 'Failed to update profile.');
      }
    } catch {
      showAlert('Error', 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const isPdf = form.idProof?.toLowerCase().includes('.pdf') || form.idProof?.toLowerCase().includes('pdf');

  const renderIdProofPreview = () => {
    if (!form.idProof) return null;
    if (isPdf) {
      return (
        <TouchableOpacity style={styles.pdfPreview} onPress={() => Linking.openURL(form.idProof)}>
          <Text style={styles.pdfIcon}>PDF</Text>
          <Text style={styles.pdfText}>ID Proof Document</Text>
          <Text style={styles.viewLink}>Open Full Size ↗</Text>
        </TouchableOpacity>
      );
    }

    return (
      <View>
        <Image source={{ uri: form.idProof }} style={styles.idProofImage} resizeMode="contain" />
        <TouchableOpacity
          style={styles.fullSizeButton}
          onPress={() => setIdProofPreviewVisible(true)}
        >
          <Text style={styles.viewLink}>Open Full Size ↗</Text>
        </TouchableOpacity>
      </View>
    );
  };

  const renderIdProofModal = () => (
    <Modal
      visible={idProofPreviewVisible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => setIdProofPreviewVisible(false)}
    >
      <View style={[styles.fullSizeOverlay, {
        paddingTop: insets.top,
        paddingBottom: insets.bottom,
      }]}>
        <View style={styles.fullSizeHeader}>
          <TouchableOpacity
            style={styles.fullSizeClose}
            onPress={() => setIdProofPreviewVisible(false)}
            accessibilityRole="button"
            accessibilityLabel="Close full-size ID proof preview"
          >
            <Text style={styles.fullSizeCloseText}>Close ×</Text>
          </TouchableOpacity>
        </View>
        <Image source={{ uri: form.idProof }} style={styles.fullSizeImage} resizeMode="contain" />
      </View>
    </Modal>
  );

  if (!profile) return <ActivityIndicator style={{ marginTop: 60 }} size="large" />;

  if (isEditing) {
    return (
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.appLanguageSection}>
          <LanguageSelector variant="inline" />
        </View>
        <Text style={styles.editHeading}>{t('profile.edit_title', 'Edit Profile Details')}</Text>

        <Text style={styles.fieldLabel}>{t('profile.full_name', 'FULL NAME')} *</Text>
        <TextInput style={styles.input} value={form.name} onChangeText={v => setForm(p => ({ ...p, name: v }))} placeholder={t('profile.full_name', 'Full name')} />

        <Text style={styles.fieldLabel}>{t('profile.phone', 'PHONE NUMBER')}</Text>
        <TextInput style={[styles.input, { color: '#999' }]} value={form.phone} editable={false} />

        <Text style={styles.fieldLabel}>{t('profile.alt_mobile', 'ALTERNATE MOBILE')}</Text>
        <TextInput style={styles.input} value={form.alternateMobile} keyboardType="phone-pad" maxLength={10}
          onChangeText={v => setForm(p => ({ ...p, alternateMobile: v.replace(/\D/g, '') }))}
          placeholder={t('profile.alt_mobile', 'Alternate mobile number')} />

        <TouchableOpacity style={styles.checkboxRow} onPress={() =>
          setForm(p => ({ ...p, phoneSameAsWhatsapp: !p.phoneSameAsWhatsapp }))}>
          <View style={[styles.checkbox, form.phoneSameAsWhatsapp && styles.checkboxChecked]}>
            {form.phoneSameAsWhatsapp && <Text style={styles.checkmark}>✓</Text>}
          </View>
          <Text style={styles.checkboxLabel}>{t('profile.phone_same_whatsapp', 'Phone same as WhatsApp number')}</Text>
        </TouchableOpacity>

        {!form.phoneSameAsWhatsapp && (
          <>
            <Text style={styles.fieldLabel}>{t('profile.whatsapp', 'WHATSAPP NUMBER')}</Text>
            <TextInput style={styles.input} value={form.whatsappNumber} keyboardType="phone-pad" maxLength={10}
              onChangeText={v => setForm(p => ({ ...p, whatsappNumber: v.replace(/\D/g, '') }))}
              placeholder={t('profile.whatsapp', 'WhatsApp number')} />
          </>
        )}

        <Text style={styles.fieldLabel}>{t('profile.address', 'ADDRESS')}</Text>
        <TextInput style={[styles.input, styles.addressInput]} value={form.address} multiline
          onChangeText={v => setForm(p => ({ ...p, address: v }))} placeholder="Your address"
          textAlignVertical="top" />

        <View style={styles.formSection}>
          <Text style={styles.fieldLabel}>LANGUAGES KNOWN</Text>
          <View style={styles.chipWrap}>
            {LANGUAGES.map(lang => {
              const selected = form.languagesKnown.includes(lang);
              return (
                <TouchableOpacity key={lang} style={[styles.chip, selected && styles.chipSelected]}
                  onPress={() => toggleLanguage(lang)}>
                  <Text style={[styles.chipText, selected && styles.chipSelectedText]}>{lang}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.formSection}>
          <Text style={styles.fieldLabel}>ID PROOF</Text>
          <Text style={styles.helper}>Aadhar / Voter ID / DL (No PAN Card) <Text style={styles.maxSize}>(Max 5MB)</Text></Text>
          <TouchableOpacity style={styles.uploadButton} onPress={handleUploadChoice}>
            <Text style={styles.uploadButtonText}>
              {fileName ? fileName : form.idProof ? '📎 Replace Uploaded File' : '📎 Choose File'}
            </Text>
          </TouchableOpacity>
          {renderIdProofPreview()}
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.cancelButton} onPress={() => setIsEditing(false)}>
            <Text style={styles.cancelButtonText}>{t('action.cancel', 'Cancel')}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.saveButton, loading && styles.disabledButton]} onPress={handleSave} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>{t('action.save', 'Save')}</Text>}
          </TouchableOpacity>
        </View>

        <CustomAlert visible={alert.visible} title={alert.title} message={alert.message} type={alert.type}
          onConfirm={() => setAlert(p => ({ ...p, visible: false }))} />
        {renderIdProofModal()}
      </ScrollView>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.appLanguageSection}>
        <LanguageSelector variant="inline" />
      </View>

      {/* Avatar */}
      <View style={styles.avatarContainer}>
        <Text style={styles.avatarText}>{form.name?.[0]?.toUpperCase() || 'U'}</Text>
      </View>
      <Text style={styles.name}>{form.name}</Text>
      <Text style={styles.info}>{form.phone}</Text>

      <TouchableOpacity style={styles.deleteButton} onPress={() => setDeleteVisible(true)}>
        <Text style={styles.deleteButtonText}>{t('profile.delete_account', 'Delete Account')}</Text>
      </TouchableOpacity>

      {/* Contact Details */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{t('profile.contact_details', 'Contact Details')}</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>{t('profile.primary_phone', 'Primary Phone')}</Text>
          <Text style={styles.infoValue}>{form.phone || '—'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>{t('profile.alt_mobile', 'Alternate Mobile')}</Text>
          <Text style={styles.infoValue}>{form.alternateMobile || '—'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>{t('profile.whatsapp', 'WhatsApp')}</Text>
          <Text style={styles.infoValue}>
            {form.phoneSameAsWhatsapp ? form.phone || '—' : form.whatsappNumber || '—'}
          </Text>
        </View>
        <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
          <Text style={styles.infoLabel}>{t('profile.address', 'Address')}</Text>
          <Text style={styles.infoValue}>{form.address || '—'}</Text>
        </View>
      </View>

      {/* Languages Known */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Languages Known</Text>
        {form.languagesKnown.length > 0 ? (
          <View style={styles.chipWrap}>
            {form.languagesKnown.map(lang => (
              <View key={lang} style={styles.chipSelected}>
                <Text style={styles.chipSelectedText}>{lang}</Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.mutedText}>No languages selected</Text>
        )}
      </View>

      {/* ID Proof */}
      <View style={styles.section}>
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>ID Proof</Text>
          {form.idProof && (
            <View style={styles.verifiedBadge}>
              <Text style={styles.verifiedText}>UPLOADED</Text>
            </View>
          )}
        </View>
        {form.idProof ? renderIdProofPreview() : (
          <Text style={styles.mutedText}>No ID proof uploaded</Text>
        )}
      </View>

      <TouchableOpacity style={styles.editButton} onPress={() => setIsEditing(true)}>
        <Text style={styles.editButtonText}>{t('action.edit', 'Edit Profile')}</Text>
      </TouchableOpacity>

      {renderIdProofModal()}

      <CustomAlert visible={alert.visible} title={alert.title} message={alert.message} type={alert.type}
        onConfirm={() => setAlert(p => ({ ...p, visible: false }))} />

      <CustomAlert
        visible={deleteVisible}
        title="Delete Account"
        message="Are you sure? This action cannot be undone."
        type="warning" showCancel cancelText="Cancel" confirmText="Delete"
        onCancel={() => setDeleteVisible(false)}
        onConfirm={async () => {
          setDeleteVisible(false);
          const res = await deleteAccount();
          if (res.success) await logout();
          else showAlert('Error', 'Failed to delete account.');
        }}
      />
    </ScrollView>
  );
};

export default ProfileScreen;

const styles = StyleSheet.create({
  container: { padding: 20, alignItems: 'center', paddingBottom: 40, backgroundColor: '#f8f9fb' },
  appLanguageSection: { width: '100%', marginBottom: 14 },
  avatarContainer: {
    width: 88, height: 88, backgroundColor: '#111827', borderRadius: 44,
    alignItems: 'center', justifyContent: 'center', marginBottom: 14,
  },
  avatarText: { color: '#fff', fontSize: 38, fontWeight: '700' },
  name: { fontSize: 23, fontWeight: '800', color: '#111827', marginBottom: 3 },
  info: { fontSize: 16, color: '#6b7280', marginTop: 2 },
  deleteButton: {
    marginTop: 12, paddingVertical: 9, paddingHorizontal: 18,
    borderWidth: 1, borderColor: '#dc4b55', borderRadius: 10, backgroundColor: '#fff',
  },
  deleteButtonText: { color: '#dc4b55', fontSize: 14, fontWeight: '600' },
  section: {
    backgroundColor: '#fff', borderRadius: 15, padding: 16, marginTop: 14, width: '100%',
    borderWidth: 1, borderColor: '#eceef1', elevation: 2,
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 5, shadowOffset: { width: 0, height: 2 },
  },
  sectionTitle: {
    color: '#9299a3', fontSize: 12, fontWeight: '800',
    textTransform: 'uppercase', marginBottom: 12,
  },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  infoRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#eceef1',
  },
  infoLabel: { color: '#7b8491', fontSize: 13, flex: 1 },
  infoValue: { color: '#252a32', fontSize: 13, fontWeight: '700', flex: 1, textAlign: 'right' },
  mutedText: { color: '#9299a3', fontSize: 13 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingVertical: 7, paddingHorizontal: 12, borderRadius: 20,
    backgroundColor: '#f0f2f5', borderWidth: 1, borderColor: '#e5e7eb',
  },
  chipText: { color: '#4b5563', fontSize: 12, fontWeight: '600' },
  chipSelected: {
    paddingVertical: 7, paddingHorizontal: 12, borderRadius: 20,
    backgroundColor: '#111827', borderWidth: 1, borderColor: '#111827',
  },
  chipSelectedText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  verifiedBadge: { backgroundColor: '#d1fae5', paddingHorizontal: 9, paddingVertical: 4, borderRadius: 12 },
  verifiedText: { color: '#047857', fontSize: 9, fontWeight: '800' },
  idProofImage: {
    width: '100%', height: 230, backgroundColor: '#f0f1f3',
    borderRadius: 12, marginTop: 8,
  },
  fullSizeButton: { alignSelf: 'flex-end', paddingVertical: 8, paddingHorizontal: 2 },
  fullSizeOverlay: { flex: 1, backgroundColor: '#000', paddingHorizontal: 16 },
  fullSizeHeader: { width: '100%', minHeight: 52, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
  fullSizeImage: { width: '100%', flex: 1 },
  fullSizeClose: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 8, backgroundColor: '#333' },
  fullSizeCloseText: { color: '#fff', fontSize: 14, fontWeight: '700' },
  pdfPreview: {
    flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14,
    backgroundColor: '#f8f9fb', borderWidth: 1, borderColor: '#e5e7eb', borderRadius: 10, marginTop: 8,
  },
  pdfIcon: { color: '#dc2626', fontSize: 12, fontWeight: '900', padding: 10, backgroundColor: '#fee2e2', borderRadius: 8 },
  pdfText: { flex: 1, color: '#374151', fontSize: 12, fontWeight: '600' },
  viewLink: { color: '#111827', fontSize: 11, fontWeight: '800' },
  editButton: {
    marginTop: 18, backgroundColor: '#000', borderRadius: 13,
    paddingVertical: 17, alignItems: 'center', width: '100%',
  },
  editButtonText: { color: '#fff', fontSize: 16, fontWeight: '800' },

  // Edit form
  editHeading: { color: '#111827', fontSize: 20, fontWeight: '800', marginBottom: 20, alignSelf: 'flex-start' },
  fieldLabel: { color: '#7b8491', fontSize: 11, fontWeight: '800', marginBottom: 7, marginTop: 13, alignSelf: 'flex-start' },
  input: {
    width: '100%', backgroundColor: '#f0f1f4', borderRadius: 9,
    paddingHorizontal: 13, paddingVertical: 12, color: '#111827', fontSize: 14, minHeight: 46,
  },
  addressInput: { minHeight: 90, paddingTop: 12, textAlignVertical: 'top' },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, marginBottom: 2, alignSelf: 'flex-start' },
  checkbox: {
    width: 19, height: 19, borderWidth: 1, borderColor: '#9ca3af',
    borderRadius: 4, marginRight: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff',
  },
  checkboxChecked: { backgroundColor: '#111827', borderColor: '#111827' },
  checkmark: { color: '#fff', fontSize: 13, fontWeight: '900' },
  checkboxLabel: { color: '#4b5563', fontSize: 12 },
  formSection: { marginTop: 18, width: '100%' },
  uploadButton: {
    borderWidth: 1, borderColor: '#d1d5db', borderRadius: 10,
    backgroundColor: '#fff', padding: 14, alignItems: 'center', marginTop: 8,
  },
  uploadButtonText: { color: '#111827', fontSize: 14, fontWeight: '600' },
  helper: { color: '#9299a3', fontSize: 11, marginTop: 4 },
  maxSize: { color: '#dc2626', fontWeight: '700' },
  actionRow: { flexDirection: 'row', gap: 12, marginTop: 24, marginBottom: 20, width: '100%' },
  cancelButton: {
    flex: 1, borderWidth: 1, borderColor: '#111827', borderRadius: 10,
    paddingVertical: 15, alignItems: 'center', backgroundColor: '#fff',
  },
  cancelButtonText: { color: '#111827', fontSize: 14, fontWeight: '700' },
  saveButton: {
    flex: 1, backgroundColor: '#0b192c', borderRadius: 10,
    paddingVertical: 15, alignItems: 'center',
  },
  saveButtonText: { color: '#fff', fontSize: 14, fontWeight: '800' },
  disabledButton: { opacity: 0.6 },
});
