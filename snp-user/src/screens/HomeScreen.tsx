import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, TouchableWithoutFeedback, ActivityIndicator, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BookScreen from './BookScreen';
import TripsScreen from './TripsScreen';
import ProfileScreen from './ProfileScreen';
import HiringScreen from './HiringScreen';
import CompleteProfileModal from './CompleteProfileModal';
import { getProfile } from '../api/authApi';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import LanguageSelector from '../components/LanguageSelector';
import CustomAlert from '../components/CustomAlert';
import EmergencySosModal from '../components/EmergencySosModal';

const HomeScreen = ({ navigation }: any) => {
  const { logout } = useAuth();
  const { t } = useLanguage();
  const [tab, setTab] = useState<'BOOK' | 'TRIPS' | 'HIRING' | 'PROFILE'>('BOOK');
  const [profile, setProfile] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [showLogoutMenu, setShowLogoutMenu] = useState(false);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [isProfileLoading, setIsProfileLoading] = useState(true);
  const [showSosModal, setShowSosModal] = useState(false);

  useEffect(() => {
    loadLocalProfile();
    loadProfile();
  }, []);

  const loadLocalProfile = async () => {
    try {
      const data = await AsyncStorage.getItem('profile');
      if (data) {
        setProfile(JSON.parse(data));
        setIsProfileLoading(false);
      }
    } catch {
    }
  };

  const loadProfile = async () => {
    if (!profile) setIsProfileLoading(true);
    try {
      const data = await getProfile();
      
      // Safely extract the user object depending on how your API nests it
      const userData = data?.user || data?.data || data;
      if (userData) {
        setProfile(userData);
        AsyncStorage.setItem('profile', JSON.stringify(userData)).catch(() => {});
      }

      if (userData && (!userData.email || !userData.address)) {
        setShowModal(true);
      }
    } finally {
      setIsProfileLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        {/* TOP ROW: PROFILE & LOGOUT */}
        <View style={styles.headerTop}>
          <Image source={require('../../assets/carlogo.png')} style={styles.logoImage} resizeMode="contain" />

          <View style={styles.headerActions}>
            <LanguageSelector />

            <View style={{ zIndex: 100, elevation: 10 }}>
              <TouchableOpacity
                style={styles.profileSection}
                onPress={() => profile && setShowLogoutMenu(!showLogoutMenu)}
              >
                {profile ? (
                  <>
                    <Text style={styles.greetingText} numberOfLines={1}>
                      {profile.name}
                    </Text>
                    <View style={styles.avatarMini}>
                      <View style={styles.avatarCircle}>
                        <Text style={styles.avatarMiniText}>
                          {profile.name?.[0]?.toUpperCase()}
                        </Text>
                      </View>
                    </View>
                  </>
                ) : (
                  <View style={styles.loaderContainer}>
                    <ActivityIndicator color="#fff" size="small" />
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.content}>
        <View style={styles.topTabBar}>
          {[
            { key: 'BOOK', label: t('nav.book_driver', 'Book') },
            { key: 'TRIPS', label: t('nav.trips', 'Trips') },
            { key: 'HIRING', label: t('nav.requests', 'Hiring') },
            { key: 'PROFILE', label: t('nav.profile', 'Profile') },
          ].map(item => (
            <TouchableOpacity
              key={item.key}
              style={[styles.tab, tab === item.key && styles.activeTab]}
              onPress={() => setTab(item.key as any)}
            >
              <Text style={[styles.tabText, tab === item.key && styles.activeTabText]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {tab === 'BOOK' && <BookScreen onBookingSuccess={() => setTab('TRIPS')} />}
        {tab === 'TRIPS' && <TripsScreen />}
        {tab === 'HIRING' && <HiringScreen />}
        {tab === 'PROFILE' && <ProfileScreen profile={profile} navigation={navigation} onProfileUpdate={loadProfile} />}
      </View>

      {showLogoutMenu && (
        <>
          <TouchableWithoutFeedback onPress={() => setShowLogoutMenu(false)}>
            {/* This overlay will catch any clicks outside the logout menu and close it. */}
            <View style={[StyleSheet.absoluteFill, { zIndex: 990 }]} />
          </TouchableWithoutFeedback>
          <TouchableOpacity style={styles.logoutMenu} onPress={() => { setShowLogoutMenu(false); setLogoutVisible(true); }}>
            <Text style={styles.logoutText}>{t('nav.logout', 'Logout')}</Text>
          </TouchableOpacity>
        </>
      )}

      <CustomAlert
        visible={logoutVisible}
        title="Logout"
        message="Are you sure you want to logout?"
        type="warning"
        showCancel
        cancelText="Cancel"
        confirmText="Logout"
        onCancel={() => setLogoutVisible(false)}
        onConfirm={handleLogout}
      />

      <TouchableOpacity
        style={styles.sosButton}
        onPress={() => setShowSosModal(true)}
        accessibilityLabel="Emergency SOS"
      >
        <Text style={styles.sosText}>SOS</Text>
      </TouchableOpacity>

      <EmergencySosModal visible={showSosModal} onClose={() => setShowSosModal(false)} />

      <CompleteProfileModal 
        visible={showModal} 
        onClose={() => setShowModal(false)}
        onComplete={loadProfile}
        profile={profile}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { 
    backgroundColor: '#fff', 
    zIndex: 100,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTop: {
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    zIndex: 100,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    zIndex: 100,
  },
  logoImage: { width: 110, height: 44 },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  profileSection: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  greetingText: { fontSize: 14, fontWeight: 'bold', color: '#000', maxWidth: 65 },
  avatarMini: { width: 36, height: 36, justifyContent: 'center', alignItems: 'center' },
  avatarCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: '#000', justifyContent: 'center', alignItems: 'center' },
  avatarMiniText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  loaderContainer: { height: 36, justifyContent: 'center', alignItems: 'center', minWidth: 80 },

  logoutMenu: {
    position: 'absolute',
    top: 80,
    right: 20,
    backgroundColor: '#fff',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    elevation: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    zIndex: 1000,
    minWidth: 120,
    alignItems: 'center',
  },
  logoutText: { color: 'red', fontWeight: 'bold', fontSize: 14 },
  topTabBar: { flexDirection: 'row', gap: 6, paddingHorizontal: 12, paddingTop: 14, paddingBottom: 12 },
  content: { flex: 1 },
  tab: { flex: 1, paddingHorizontal: 4, paddingVertical: 11, borderRadius: 24, backgroundColor: '#f5f5f5', alignItems: 'center' },
  activeTab: { backgroundColor: '#000' },
  tabText: { color: '#666', fontWeight: 'bold', fontSize: 13 },
  activeTabText: { color: '#fff' },
  sosButton: {
    position: 'absolute',
    right: 20,
    bottom: 24,
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#dc2626',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    zIndex: 1000,
    borderWidth: 2,
    borderColor: '#fff',
  },
  sosText: { color: '#fff', fontWeight: '900', fontSize: 12, letterSpacing: 1 },
});

export default HomeScreen;