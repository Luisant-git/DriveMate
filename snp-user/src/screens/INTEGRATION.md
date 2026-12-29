SNP mobile language selector integration

1) Copy LanguageContext.tsx into your React Native project's context/ folder.
2) Copy LanguageSelector.tsx into your components/ folder. If your folder layout differs, update its import:
   ../context/LanguageContext
3) Install AsyncStorage if it is not already installed:
   npx expo install @react-native-async-storage/async-storage

4) Wrap the app ONCE at the root (usually App.tsx), outside NavigationContainer:

   import { LanguageProvider } from './src/context/LanguageContext';

   export default function App() {
     return (
       <LanguageProvider>
         <NavigationContainer>
           {/* existing navigators */}
         </NavigationContainer>
       </LanguageProvider>
     );
   }

   Keep your existing providers and navigation structure; just add LanguageProvider around them.
   Do not add a second LanguageProvider inside HomeScreen.

5) In HomeScreen.tsx:
   - Add: import LanguageSelector from '../components/LanguageSelector';
     (adjust the relative path to your actual components folder)
   - In the headerTop View, put <LanguageSelector /> before the profileSection View:
       <View style={styles.headerTop}>
         <Text style={styles.headerTitle}>SNP</Text>
         <View style={styles.headerActions}>
           <LanguageSelector />
           <View style={{ zIndex: 100, elevation: 10 }}>
             ...your existing profileSection...
           </View>
         </View>
       </View>
   - Add this style:
       headerActions: {
         flexDirection: 'row',
         alignItems: 'center',
         gap: 8,
         zIndex: 100,
       },

6) Example translations:
   const { t } = useLanguage();
   <Text>{t('nav.trips', 'Trips')}</Text>
   <Text>{t('booking.pickup', 'Pickup Location')}</Text>

Important:
- The language selector and modal are functional and persist the selected language in AsyncStorage.
- The web source defines translations for en, ta, hi, te, kn and ml. This file carries over that same translation dictionary.
- Switching the language only changes strings that are actually rendered through t(key). It does not automatically translate every hard-coded string in BookScreen, TripsScreen, ProfileScreen, alerts, etc. Those screens need to use useLanguage() and t(...) for each visible label.
