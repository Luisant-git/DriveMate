import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useLanguage, SUPPORTED_LANGUAGES, LanguageCode } from '../context/LanguageContext';

interface LanguageSelectorProps {
  variant?: 'customer' | 'navbar' | 'light' | 'inline';
}

const LanguageSelector = ({ variant = 'customer' }: LanguageSelectorProps) => {
  const {
    language,
    setLanguage,
    currentLanguage,
    t,
    isLanguageModalOpen,
    openLanguageModal,
    closeLanguageModal,
  } = useLanguage();

  const [searchQuery, setSearchQuery] = useState('');

  const filteredLanguages = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return SUPPORTED_LANGUAGES;
    return SUPPORTED_LANGUAGES.filter(item =>
      item.nativeName.toLowerCase().includes(query) ||
      item.englishName.toLowerCase().includes(query) ||
      item.code.toLowerCase().includes(query)
    );
  }, [searchQuery]);

  const selectLanguage = async (code: LanguageCode) => {
    await setLanguage(code);
    setSearchQuery('');
    closeLanguageModal();
  };

  return (
    <>
      {variant === 'inline' ? (
        <Pressable
          onPress={openLanguageModal}
          style={styles.inlineTrigger}
          accessibilityRole="button"
          accessibilityLabel={t('profile.app_language', 'App Language')}
        >
          <View style={styles.inlineIcon}>
            <Text style={styles.inlineIconText}>◎</Text>
          </View>
          <View style={styles.inlineCopy}>
            <Text style={styles.inlineLabel}>{t('profile.app_language', 'App Language')}</Text>
            <Text style={styles.inlineValue}>
              {currentLanguage.nativeName} ({currentLanguage.englishName})
            </Text>
          </View>
          <View style={styles.inlineChange}>
            <Text style={styles.inlineChangeText}>{t('action.change', 'Change')}</Text>
            <Text style={styles.inlineArrow}>›</Text>
          </View>
        </Pressable>
      ) : (
        <Pressable
          onPress={openLanguageModal}
          style={[
            styles.trigger,
            variant === 'navbar' && styles.navbarTrigger,
            variant === 'light' && styles.lightTrigger,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Select Language"
        >
          <Text style={[styles.globe, variant === 'navbar' && styles.navbarGlobe]}>◎</Text>
          <Text style={[
            styles.triggerText,
            variant === 'navbar' && styles.navbarTriggerText,
            variant === 'light' && styles.lightTriggerText,
          ]}>
            {currentLanguage.nativeName}
          </Text>
          <Text style={[
            styles.chevron,
            variant === 'navbar' && styles.navbarChevron,
            variant === 'light' && styles.lightChevron,
          ]}>⌄</Text>
        </Pressable>
      )}

      <Modal
        visible={isLanguageModalOpen}
        transparent
        animationType="fade"
        onRequestClose={closeLanguageModal}
        statusBarTranslucent
      >
        <Pressable style={styles.backdrop} onPress={closeLanguageModal}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <View style={styles.headerIcon}>
                <Text style={styles.headerGlobe}>◎</Text>
              </View>
              <View style={styles.headerCopy}>
                <Text style={styles.title}>{t('lang.title', 'Select your preferred language')}</Text>
                <Text style={styles.subtitle}>
                  {t('lang.subtitle', 'Choose the language you would like to use across DriveMate')}
                </Text>
              </View>
              <Pressable onPress={closeLanguageModal} hitSlop={10} style={styles.closeButton}>
                <Text style={styles.closeText}>×</Text>
              </Pressable>
            </View>

            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={t('lang.search', 'Search language...')}
              placeholderTextColor="#98A2B3"
              style={styles.searchInput}
              autoCorrect={false}
              autoCapitalize="none"
            />

            <FlatList
              data={filteredLanguages}
              keyExtractor={item => item.code}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => {
                const selected = language === item.code;
                return (
                  <Pressable
                    onPress={() => selectLanguage(item.code)}
                    style={[styles.languageRow, selected && styles.selectedRow]}
                  >
                    <View>
                      <Text style={[styles.nativeName, selected && styles.selectedText]}>
                        {item.nativeName}
                      </Text>
                      <Text style={[styles.englishName, selected && styles.selectedSubtext]}>
                        {item.englishName}
                      </Text>
                    </View>
                    <View style={[styles.radio, selected && styles.radioSelected]}>
                      {selected ? <Text style={styles.check}>✓</Text> : null}
                    </View>
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No languages found matching "{searchQuery}"</Text>
              }
            />

            <View style={styles.footer}>
              <Text style={styles.currentLanguage}>
                {currentLanguage.nativeName} ({currentLanguage.englishName})
              </Text>
              <Pressable onPress={closeLanguageModal} style={styles.doneButton}>
                <Text style={styles.doneText}>{t('lang.done', 'Done')}</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 22,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  navbarTrigger: { backgroundColor: '#171717', borderColor: '#404040' },
  lightTrigger: { backgroundColor: '#FFFFFF', borderColor: '#D0D5DD' },
  globe: { color: '#009EFF', fontSize: 17, fontWeight: '700' },
  navbarGlobe: { color: '#D0D5DD' },
  triggerText: { color: '#0F172A', fontSize: 11, fontWeight: '700' },
  navbarTriggerText: { color: '#FFFFFF' },
  lightTriggerText: { color: '#101828' },
  chevron: { color: '#0F172A', fontSize: 14, marginTop: -4 },
  navbarChevron: { color: '#D0D5DD' },
  lightChevron: { color: '#667085' },
  inlineTrigger: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E4E7EC',
  },
  inlineIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#0B192C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineIconText: { color: '#FFFFFF', fontSize: 19 },
  inlineCopy: { flex: 1, marginHorizontal: 10 },
  inlineLabel: { color: '#101828', fontSize: 12, fontWeight: '800' },
  inlineValue: { color: '#667085', fontSize: 11, marginTop: 3 },
  inlineChange: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E4E7EC',
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  inlineChangeText: { color: '#344054', fontSize: 11, fontWeight: '700' },
  inlineArrow: { color: '#667085', fontSize: 16, marginLeft: 4, marginTop: -2 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.60)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 18,
  },
  modalCard: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '82%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F2F4',
  },
  headerIcon: {
    width: 42, height: 42, borderRadius: 14,
    backgroundColor: '#0B192C', alignItems: 'center', justifyContent: 'center',
    marginRight: 11,
  },
  headerGlobe: { color: '#FFFFFF', fontSize: 23 },
  headerCopy: { flex: 1 },
  title: { color: '#101828', fontSize: 15, fontWeight: '800' },
  subtitle: { color: '#667085', fontSize: 11, marginTop: 3, lineHeight: 16 },
  closeButton: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: '#F2F4F7', alignItems: 'center', justifyContent: 'center',
    marginLeft: 6,
  },
  closeText: { color: '#667085', fontSize: 23, lineHeight: 25 },
  searchInput: {
    marginHorizontal: 18, marginTop: 14, marginBottom: 8,
    paddingHorizontal: 14, paddingVertical: 11,
    borderRadius: 12, backgroundColor: '#F8FAFC',
    borderWidth: 1, borderColor: '#E4E7EC',
    color: '#101828', fontSize: 14,
  },
  listContent: { paddingHorizontal: 18, paddingBottom: 12 },
  languageRow: {
    minHeight: 66, paddingHorizontal: 14, paddingVertical: 11,
    marginTop: 8, borderRadius: 15, borderWidth: 1,
    borderColor: '#E4E7EC', backgroundColor: '#FFFFFF',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  selectedRow: { backgroundColor: '#171717', borderColor: '#171717' },
  nativeName: { color: '#101828', fontSize: 15, fontWeight: '700' },
  englishName: { color: '#667085', fontSize: 11, marginTop: 3 },
  selectedText: { color: '#FFFFFF' },
  selectedSubtext: { color: '#D0D5DD' },
  radio: {
    width: 23, height: 23, borderRadius: 12,
    borderWidth: 2, borderColor: '#D0D5DD',
    alignItems: 'center', justifyContent: 'center',
  },
  radioSelected: { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
  check: { color: '#101828', fontSize: 14, fontWeight: '900' },
  emptyText: { textAlign: 'center', color: '#98A2B3', paddingVertical: 28, fontSize: 13 },
  footer: {
    padding: 14, borderTopWidth: 1, borderTopColor: '#F1F2F4',
    backgroundColor: '#FAFAFA', flexDirection: 'row',
    alignItems: 'center', justifyContent: 'space-between',
  },
  currentLanguage: { color: '#667085', fontSize: 11, fontWeight: '600', flex: 1 },
  doneButton: { backgroundColor: '#0B192C', borderRadius: 11, paddingHorizontal: 20, paddingVertical: 10 },
  doneText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
});

export default LanguageSelector;
