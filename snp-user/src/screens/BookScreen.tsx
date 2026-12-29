  import React, { useState, useRef, useEffect } from 'react';
  import {
    View,
    Text,
    TouchableOpacity,
    StyleSheet,
    FlatList,
    ActivityIndicator,
    ScrollView
  } from 'react-native';
  import { useSafeAreaInsets } from 'react-native-safe-area-context';
  import MapView, { Marker } from 'react-native-maps';
  import MapViewDirections from 'react-native-maps-directions';


  import * as Location from 'expo-location';
  import { createTrip } from '../api/tripApi';
  import { checkServiceAvailability } from '../api/serviceArea';
  import { GooglePlacesAutocomplete } from 'react-native-google-places-autocomplete';
  import DateTimePicker from '@react-native-community/datetimepicker';
  import TermsAndConditionsModal from './TermsAndConditionsModal';
  import { Ionicons } from '@expo/vector-icons';
  import CustomAlert from '../components/CustomAlert';

  // for example, using environment variables, and not to hardcode it.
  // Make sure this key has "Directions API", "Places API", and "Maps SDK for Android/iOS" enabled in your Google Cloud Console.
  const GOOGLE_MAPS_API_KEY = 'AIzaSyAfUP27GUuOL0cBm_ROdjE2n6EyVKesIu8';

  const normalizePlace = (value: string) =>
    String(value || '').toLowerCase().replace(/,\s*india\s*$/, '').replace(/\s+/g, ' ').trim();

  function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c; // Distance in km
    return d;
  }

  function deg2rad(deg: number) {
    return deg * (Math.PI / 180);
  }

  const BookScreen = ({ onBookingSuccess }: { onBookingSuccess?: () => void }) => {
    const insets = useSafeAreaInsets();

    const [from, setFrom] = useState<{ description: string; location: { lat: number; lng: number } | null }>({ description: '', location: null });
    const [to, setTo] = useState<{ description: string; location: { lat: number; lng: number } | null }>({ description: '', location: null });

    const [serviceType, setServiceType] = useState('LOCAL_HOURLY');
    const [tripType, setTripType] = useState('One Way');
    const [driverType, setDriverType] = useState('Daily Driver');
    const [driverService, setDriverService] = useState('Acting Driver');
    const [whenNeeded, setWhenNeeded] = useState('Immediately');
    const [duration, setDuration] = useState('4 Hrs');
    const [carType, setCarType] = useState('Manual');
    const [vehicleType, setVehicleType] = useState('Hatchback');
    const [hoursPerDay, setHoursPerDay] = useState('8 Hours');
    const [daysPerWeek, setDaysPerWeek] = useState('6 Days');

    // ✅ NEW
    const [date, setDate] = useState('');
    const [time, setTime] = useState('');
    const [dateObj, setDateObj] = useState(new Date());
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [returnDate, setReturnDate] = useState('');
    const [returnTime, setReturnTime] = useState('');
    const [returnDateObj, setReturnDateObj] = useState(new Date());
    const [showReturnDatePicker, setShowReturnDatePicker] = useState(false);
    const [showTimeModal, setShowTimeModal] = useState(false);
    const [showReturnTimeModal, setShowReturnTimeModal] = useState(false);

    const [agree, setAgree] = useState(false);
    const [loading, setLoading] = useState(false);
    const [showTerms, setShowTerms] = useState(false);
    const [showChargesModal, setShowChargesModal] = useState(false);
    const [showPaymentModal, setShowPaymentModal] = useState(false);
    const [showOutstationModal, setShowOutstationModal] = useState(false);
    const [openDropdown, setOpenDropdown] = useState<string | null>(null);
    const [alert, setAlert] = useState({ visible: false, title: '', message: '', type: 'error' as 'success' | 'error' | 'warning' | 'info' });
    const [bookingSuccessVisible, setBookingSuccessVisible] = useState(false);

    const showAlert = (title: string, message: string, type: 'success' | 'error' | 'warning' | 'info' = 'error') =>
      setAlert({ visible: true, title, message, type });

    const fromRef = useRef<any>(null);
    const toRef = useRef<any>(null);
    const mapRef = useRef<any>(null);

    const [estimate, setEstimate] = useState<number | null>(null);
    const [pricing, setPricing] = useState<any>(null);
    const [estimateLoading, setEstimateLoading] = useState(false);
    const [routeDistance, setRouteDistance] = useState<number | null>(null);
    const [routeDuration, setRouteDuration] = useState<number | null>(null);
    const promptedOutstationRouteRef = useRef<string | null>(null);

    // ✅ FIXED LOGIC
    const showDropLocation =
      serviceType === 'OUTSTATION' || tripType === 'One Way';

    const isFormValid =
      from.description.trim() !== '' &&
      (showDropLocation ? to.description.trim() !== '' : true) &&
      agree;

    const showScheduleFields =
      serviceType === 'OUTSTATION' || whenNeeded === 'Schedule';

    const resetForm = () => {
      setFrom({ description: '', location: null });
      setTo({ description: '', location: null });
      setRouteDistance(null);
      setRouteDuration(null);
      setDriverType('Daily Driver');
      setDriverService('Acting Driver');
      setWhenNeeded('Immediately');
      setCarType('Manual');
      setVehicleType('Hatchback');
      setDate('');
      setTime('');
      setDateObj(new Date());
      setReturnDate('');
      setReturnTime('');
      setReturnDateObj(new Date());
      setShowReturnDatePicker(false);
      setAgree(false);
      fromRef.current?.setAddressText('');
      toRef.current?.setAddressText('');
    };

    const fetchEstimate = async () => {
      try {
        setEstimateLoading(true);
        
        const packageType = serviceType;
        let url = `https://api.makecallsnp.com/api/pricing-packages/estimate?packageType=${packageType}`;
        let hours = parseInt(duration);
        const isImmediate = whenNeeded === 'Immediately';

        if (packageType === 'LOCAL_HOURLY') {
          const distance = tripType === 'One Way' ? routeDistance ?? 0 : 0;
          url += `&hours=${hours}&distance=${Math.round(distance)}&whenNeeded=${encodeURIComponent(whenNeeded)}&isImmediate=${isImmediate}`;
        } else { // OUTSTATION
          setEstimate(null);
          setPricing(null);
          if (!from.location || !to.location || routeDistance === null) {
            setEstimateLoading(false);
            return;
          }

          let distance = routeDistance;
          
          if (tripType === 'Round Trip') {
              distance *= 2;
          }

          url += `&distance=${Math.round(distance)}&whenNeeded=${encodeURIComponent(whenNeeded)}&isImmediate=${isImmediate}`;
        }
        
        const res = await fetch(url);
        const data = await res.json();
    
        let finalEstimate = data.estimate;
        let finalPricing = data.pricing;

        if (finalPricing && !finalPricing.description) {
          finalPricing.description = `${finalPricing.hours || hours} Hour Package`;
        }

        if (packageType === 'LOCAL_HOURLY' && finalPricing) {
          finalEstimate = isImmediate
            ? finalPricing.immediateCharge
            : finalPricing.minimumCharge;

          if (tripType === 'One Way' && routeDistance !== null) {
            hours = finalPricing.hours || (routeDistance >= 60 ? 6 : hours);
            setDuration(`${hours} Hrs`);
          }

          finalPricing = {
            ...finalPricing,
            displayExtraPerHour: isImmediate
              ? finalPricing.extraPerHourImm
              : finalPricing.extraPerHour,
            description:
              tripType === 'One Way' && routeDistance !== null && routeDistance >= 60
                ? `${hours} Hours Package (Min KM 60)`
                : finalPricing.description || `${hours} Hour Package`,
          };
        }

        if (packageType === 'OUTSTATION' && data.pricing?.hours) {
          setDuration(`${data.pricing.hours} Hrs`);
          hours = data.pricing.hours; // update hours for fallback logic
        }

        // Fallbacks if API is missing data
        if (!finalEstimate && packageType === 'LOCAL_HOURLY') {
          finalEstimate = hours === 4 ? 500 : hours * 125;
        }
        if (!finalPricing) {
          if (packageType === 'LOCAL_HOURLY' && tripType === 'One Way' && routeDistance !== null) {
            hours = routeDistance >= 60 ? 6 : hours;
            setDuration(`${hours} Hrs`);
          }

          finalPricing = {
            description:
              packageType === 'LOCAL_HOURLY' && tripType === 'One Way' && routeDistance !== null && routeDistance >= 60
                ? `${hours} Hours Package (Min KM 60)`
                : `${hours} Hrs ${packageType === 'LOCAL_HOURLY' ? 'Local' : 'Outstation'} Package`,
            extraPerHour: 100,
            displayExtraPerHour: 100,
          };
          if (packageType === 'OUTSTATION' && data.success === false) {
            showAlert('Estimate Error', 'Could not fetch estimate for the selected route.', 'warning');
          }
        }

        setEstimate(finalEstimate);
        setPricing(finalPricing);
      } catch {
        setEstimate(null);
        setPricing(null);
      } finally {
        setEstimateLoading(false);
      }
    };

    useEffect(() => {
      if (serviceType === 'LOCAL_HOURLY') {
        fetchEstimate();
      }
    }, [duration, serviceType, whenNeeded, tripType, routeDistance, from.location, to.location]);

    useEffect(() => {
      if (serviceType === 'OUTSTATION' && from.location && to.location && routeDistance !== null) {
        fetchEstimate();
      } else if (serviceType === 'OUTSTATION') {
        setEstimate(null);
        setPricing(null);
      }
    }, [from.location, to.location, tripType, serviceType, whenNeeded, routeDistance]);

    useEffect(() => {
      if (
        driverType !== 'Monthly Driver' ||
        serviceType !== 'LOCAL_HOURLY' ||
        !from.location ||
        !to.location ||
        routeDistance === null ||
        routeDistance <= 40
      ) {
        return;
      }

      const routeKey = `${from.location.lat},${from.location.lng}|${to.location.lat},${to.location.lng}`;
      if (promptedOutstationRouteRef.current === routeKey) {
        return;
      }
      promptedOutstationRouteRef.current = routeKey;

      setShowOutstationModal(true);
    }, [driverType, serviceType, from, to, routeDistance]);

    // Smoothly animate map to pickup location if drop-off isn't selected yet
    useEffect(() => {
      if (from.location && mapRef.current && !to.location) {
        mapRef.current.animateToRegion({
          latitude: from.location.lat,
          longitude: from.location.lng,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }, 1000);
      }
    }, [from.location, to.location]);

    const handleBook = async (paymentMethod: string) => {
      setShowPaymentModal(false);

      if (!from.description || (showDropLocation && !to.description)) {
        showAlert('Required', 'Please enter pickup and drop locations.', 'warning');
        return;
      }

      if (!from.description.includes(',')) {
        showAlert('Invalid', 'Please select a proper pickup location.', 'warning');
        return;
      }

      if (showDropLocation && !to.description.includes(',')) {
        showAlert('Invalid', 'Please select a proper drop location.', 'warning');
        return;
      }

      if (
        showDropLocation &&
        normalizePlace(from.description) === normalizePlace(to.description)
      ) {
        showAlert('Invalid', 'Pickup and drop cannot be the same location.', 'warning');
        return;
      }

      if (!agree) {
        showAlert('Terms', 'Please accept the terms & conditions.', 'warning');
        return;
      }

      if (driverType === 'Monthly Driver' && serviceType === 'OUTSTATION' && estimate === null) {
        showAlert('Estimate unavailable', 'Please wait for the Outstation fare estimate before booking.', 'warning');
        return;
      }

      if (serviceType === 'OUTSTATION' && tripType === 'Round Trip') {
        if (!date || !time) {
          showAlert('Required', 'Please select From Date & Time.', 'warning');
          return;
        }
        if (!returnDate || !returnTime) {
          showAlert('Required', 'Please select To Date & Time (Return).', 'warning');
          return;
        }
        if (returnDate < date) {
          showAlert('Invalid Date', 'Return date cannot be before the From date.', 'warning');
          return;
        }
      }

      setLoading(true);

      try {
        if (!from.location) {
          showAlert('Invalid', 'Please select a proper pickup location.', 'warning');
          setLoading(false);
          return;
        }

        try {
          const availability = await checkServiceAvailability(from.location.lat, from.location.lng);
          if (!availability?.available) {
            showAlert(
              'Service unavailable',
              'Sorry, service is not available in the selected pickup area.',
              'warning'
            );
            setLoading(false);
            return;
          }

          if (
            serviceType !== 'OUTSTATION' &&
            showDropLocation &&
            to.location
          ) {
            try {
              const dropAvailability = await checkServiceAvailability(to.location.lat, to.location.lng);
              if (!dropAvailability?.available) {
                showAlert(
                  'Service unavailable',
                  'Sorry, service is not available in the selected drop area.',
                  'warning'
                );
                setLoading(false);
                return;
              }
            } catch {
              showAlert('Error', 'Unable to verify drop-area service availability. Please try again.');
              setLoading(false);
              return;
            }
          }
        } catch {
          showAlert('Error', 'Unable to verify service availability. Please try again.');
          setLoading(false);
          return;
        }

        let startDateTimeObj = new Date();
        if (date && time) {
          const [timePart, timeModifier] = time.split(' ');
          const modifier = timeModifier?.toLowerCase();
          let [hours, minutes] = timePart.split(':');
          let hrs = parseInt(hours, 10);
          if (hrs === 12) hrs = 0;
          if (modifier === 'pm') hrs += 12;
          
          startDateTimeObj = new Date(dateObj);
          startDateTimeObj.setHours(hrs, parseInt(minutes, 10), 0, 0);
        }

        let endDateTimeObj: Date | null = null;
        if (
          serviceType === 'OUTSTATION' &&
          tripType === 'Round Trip' &&
          returnDate &&
          returnTime
        ) {
          const [timePart, timeModifier] = returnTime.split(' ');
          const modifier = timeModifier?.toLowerCase();
          const [hours, minutes] = timePart.split(':');
          let hrs = parseInt(hours, 10);
          if (hrs === 12) hrs = 0;
          if (modifier === 'pm') hrs += 12;

          endDateTimeObj = new Date(returnDateObj);
          endDateTimeObj.setHours(hrs, parseInt(minutes, 10), 0, 0);
        }

        const normalizedDriverType =
          driverType === 'Daily Driver'
            ? driverService
            : driverType;

        const res = await createTrip({
          pickupLocation: from.description,
          dropLocation: showDropLocation ? to.description : '',
          serviceType,
          tripType,
          driverType: normalizedDriverType,
          duration,
          carType,
          vehicleType,
          ...(driverType === 'Monthly Driver' && {
            hoursPerDay: hoursPerDay === '1 Day' ? 12 : parseInt(hoursPerDay, 10),
            daysPerWeek: daysPerWeek === '12 Hours' ? 12 : parseInt(daysPerWeek, 10),
          }),
          estimateAmount: driverType === 'Monthly Driver' && serviceType !== 'OUTSTATION'
            ? monthlyAmount
            : estimate,
          startDateTime: startDateTimeObj.toISOString(),
          ...(endDateTimeObj && {
            endDateTime: endDateTimeObj.toISOString(),
          }),
          paymentMethod,
        });

        if (res.success) {
          setBookingSuccessVisible(true);
        } else {
          showAlert('Error', 'Booking failed. Please try again.');
        }
      } catch (e) {
        showAlert('Error', 'Something went wrong. Please try again.');
      }

      setLoading(false);
    };

    const fetchMyLocation = async () => {
      try {
        setLoading(true);

        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          showAlert('Permission Denied', 'Location permission is required to use this feature.', 'warning');
          return;
        }

        const loc = await Location.getCurrentPositionAsync({});
        const [addr] = await Location.reverseGeocodeAsync({
          latitude: loc.coords.latitude,
          longitude: loc.coords.longitude,
        });

        if (addr) {
          const formatted = [
            addr.name,
            addr.street,
            addr.city,
            addr.region,
          ]
            .filter(Boolean)
            .join(', ');

          setFrom({
            description: formatted,
            location: { lat: loc.coords.latitude, lng: loc.coords.longitude },
          });
          fromRef.current?.setAddressText(formatted);
        }
      } catch {
        showAlert('Error', 'Could not fetch your current location.');
      } finally {
        setLoading(false);
      }
    };

    const formatDateLocal = (value: Date) => {
      const yyyy = value.getFullYear();
      const mm = String(value.getMonth() + 1).padStart(2, '0');
      const dd = String(value.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    };

    const formatDateDisplay = (value: string) => {
      if (!value) return 'dd-mm-yyyy';
      const [yyyy, mm, dd] = value.split('-');
      return `${dd}-${mm}-${yyyy}`;
    };

    const isSameLocalDate = (date1: Date, date2: Date) => {
      return (
        date1.getFullYear() === date2.getFullYear() &&
        date1.getMonth() === date2.getMonth() &&
        date1.getDate() === date2.getDate()
      );
    };

    const onChangeDate = (event: any, selectedDate?: Date) => {
      setShowDatePicker(false);
      if (event?.type === 'dismissed' || !selectedDate) {
        return;
      }

      const selected = new Date(selectedDate);
      selected.setHours(0, 0, 0, 0);
      setDateObj(selected);
      const formatted = formatDateLocal(selected);
      setDate(formatted);
      setTime('');

      if (returnDateObj < selected) {
        setReturnDateObj(new Date(selected));
        setReturnDate(formatted);
        setReturnTime('');
      }
    };

    const onChangeReturnDate = (
      event: any,
      selectedDate?: Date
    ) => {
      setShowReturnDatePicker(false);
      if (event?.type === 'dismissed' || !selectedDate) {
        return;
      }

      const selected = new Date(selectedDate);
      selected.setHours(0, 0, 0, 0);

      if (selected < dateObj) {
        showAlert(
          'Invalid Date',
          'Return date cannot be before the From date.',
          'warning'
        );
        return;
      }

      setReturnDateObj(selected);
      const formatted = formatDateLocal(selected);
      setReturnDate(formatted);
      setReturnTime('');
    };

    const getAvailableTimeSlots = () => {
      const slots: string[] = [];
      const now = new Date();
      let startTime: Date;

      if (isSameLocalDate(dateObj, now)) {
        startTime = new Date();
        startTime.setMinutes(startTime.getMinutes() + 30);
        startTime.setSeconds(0);
        startTime.setMilliseconds(0);

        const minutes = startTime.getMinutes();
        if (minutes <= 30) {
          startTime.setMinutes(30);
        } else {
          startTime.setHours(startTime.getHours() + 1);
          startTime.setMinutes(0);
        }
      } else {
        startTime = new Date(dateObj);
        startTime.setHours(0, 0, 0, 0);
      }

      for (let i = 0; i < 48; i++) {
        const slot = new Date(
          startTime.getTime() + i * 30 * 60 * 1000
        );
        if (slot.getDate() !== dateObj.getDate()) {
          break;
        }

        const hours = slot.getHours();
        const minutes = slot.getMinutes();
        const displayHours = hours % 12 || 12;
        const displayMinutes = minutes.toString().padStart(2, '0');
        const period = hours >= 12 ? 'PM' : 'AM';
        slots.push(`${displayHours}:${displayMinutes} ${period}`);
      }

      return slots;
    };

    const getReturnTimeSlots = () => {
      const slots: string[] = [];
      const now = new Date();
      let startTime: Date;

      if (isSameLocalDate(returnDateObj, now)) {
        startTime = new Date();
        startTime.setMinutes(startTime.getMinutes() + 30);
        startTime.setSeconds(0);
        startTime.setMilliseconds(0);

        const minutes = startTime.getMinutes();
        if (minutes <= 30) {
          startTime.setMinutes(30);
        } else {
          startTime.setHours(startTime.getHours() + 1);
          startTime.setMinutes(0);
        }
      } else {
        startTime = new Date(returnDateObj);
        startTime.setHours(0, 0, 0, 0);
      }

      if (date && returnDate && date === returnDate && time) {
        const [timePart, period] = time.split(' ');
        const [hours, minutes] = timePart.split(':');
        let fromHours = Number(hours);

        if (period === 'PM' && fromHours !== 12) {
          fromHours += 12;
        }
        if (period === 'AM' && fromHours === 12) {
          fromHours = 0;
        }

        const fromTime = new Date(returnDateObj);
        fromTime.setHours(fromHours, Number(minutes), 0, 0);
        const minimumReturnTime = new Date(
          fromTime.getTime() + 30 * 60 * 1000
        );

        if (minimumReturnTime > startTime) {
          startTime = minimumReturnTime;
        }
      }

      for (let i = 0; i < 48; i++) {
        const slot = new Date(
          startTime.getTime() + i * 30 * 60 * 1000
        );
        if (slot.getDate() !== returnDateObj.getDate()) {
          break;
        }

        const hours = slot.getHours();
        const minutes = slot.getMinutes();
        const displayHours = hours % 12 || 12;
        const displayMinutes = minutes.toString().padStart(2, '0');
        const period = hours >= 12 ? 'PM' : 'AM';
        slots.push(`${displayHours}:${displayMinutes} ${period}`);
      }

      return slots;
    };

    const getUsageOptions = () => {
      const maxHours = serviceType === 'OUTSTATION' ? 30 : 12;
      return Array.from({ length: maxHours - 3 }, (_, i) => `${i + 4} Hrs`);
    };

    // Monthly pricing fetched from API — same endpoint as web CustomerPortal
    const [monthlyPricingList, setMonthlyPricingList] = useState<any[]>([]);

    useEffect(() => {
      fetch('https://api.makecallsnp.com/api/monthly-pricing')
        .then(r => r.json())
        .then(d => { if (d?.success) setMonthlyPricingList(d.pricing || []); })
        .catch(() => {});
    }, []);

    const getMonthlyDetails = () => {
      const hPerDay = hoursPerDay.replace(' Hours', '').replace(' Day', ' day').toLowerCase();
      const dPerWeek = daysPerWeek.replace(' Days', '').replace(' Hours', '');
      const vType = vehicleType.toLowerCase();
      const matchesVehicle = (pricingItem: any) => {
        const pricingVehicle = String(pricingItem.vehicleType || '').toLowerCase();
        return pricingVehicle === vType ||
          (vType === 'hatchback' && pricingVehicle === 'sedan') ||
          ((vType === 'suv' || vType === 'mpv') &&
            (pricingVehicle.includes('suv') || pricingVehicle.includes('mpv')));
      };
      const matchesHours = (pricingItem: any) =>
        String(pricingItem.hoursPerDay).toLowerCase() === hPerDay;
      const matchesDays = (pricingItem: any) =>
        String(pricingItem.daysPerWeek).toLowerCase().includes(dPerWeek);

      const match = monthlyPricingList.find(pricingItem =>
        pricingItem.isActive &&
        matchesVehicle(pricingItem) &&
        matchesHours(pricingItem) &&
        matchesDays(pricingItem)
      ) || monthlyPricingList.find(pricingItem =>
        pricingItem.isActive &&
        matchesVehicle(pricingItem) &&
        matchesHours(pricingItem)
      ) || monthlyPricingList.find(pricingItem =>
        pricingItem.isActive &&
        matchesHours(pricingItem)
      );
      let price = 0;
      let extraHr = 90;
      if (match) {
        extraHr = match.extraPerHour || 90;
        price = dPerWeek === '6' ? (match.charge6Days || match.charge5Days || 0)
              : dPerWeek === '5' ? (match.charge5Days || match.charge6Days || 0)
              : (match.charge6Days || match.charge5Days || 0);
      }
      if (!price) {
        const hours = hPerDay === '1 day' ? 12 : parseInt(hPerDay, 10) || 8;
        const days = dPerWeek === '12' ? 1 : parseInt(dPerWeek, 10) || 6;
        price = hours * days * 4 * 100;
      }
      return { price, extraHr };
    };

    const { price: monthlyAmount, extraHr: monthlyExtraPerHour } = getMonthlyDetails();
    const isMonthlyOutstation = driverType === 'Monthly Driver' && serviceType === 'OUTSTATION';
    const displayedAmount = isMonthlyOutstation
      ? estimate
      : driverType === 'Monthly Driver'
        ? monthlyAmount
        : estimate;
    const displayedAmountText = displayedAmount === null
      ? (estimateLoading ? 'Calculating...' : '—')
      : `₹${displayedAmount}`;

    const renderDropdown = (
      label: string,
      value: string,
      options: string[],
      key: string,
      onSelect: (v: string) => void
    ) => (
      <View
        style={[
          styles.dropdownWrapper,
          openDropdown === key && styles.dropdownWrapperOpen,
        ]}
      >
        {label ? <Text style={styles.label}>{label}</Text> : null}

        <TouchableOpacity
          style={styles.dropdownBox}
          onPress={() =>
            setOpenDropdown(openDropdown === key ? null : key)
          }
        >
          <Text style={styles.dropdownValue}>{value}</Text>
          <Text style={styles.dropdownArrow}>
            {openDropdown === key ? '▲' : '▼'}
          </Text>
        </TouchableOpacity>

        {openDropdown === key && (
          <View
            style={[
              styles.dropdownList,
              key === 'vehicle' && styles.dropdownListAbove,
            ]}
          >
            <ScrollView
              style={styles.dropdownScroll}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
            >
              {options.length === 0 ? (
                <Text style={styles.noSlotsText}>
                  No slots available
                </Text>
              ) : (
                options.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={[
                      styles.dropdownItem,
                      value === opt && styles.selectedDropdownItem,
                    ]}
                    onPress={() => {
                      onSelect(opt);
                      setOpenDropdown(null);
                    }}
                  >
                    <Text style={styles.dropdownItemText}>{opt}</Text>
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
          </View>
        )}
      </View>
    );

    return (
      <View style={{ flex: 1 }}>
        <FlatList
          style={{ flex: 1 }}
          data={[]}
          renderItem={() => null}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.container}
          ListHeaderComponent={
            <>
              {/* DRIVER TYPE */}
              <View style={styles.driverTypeRow}>
                <TouchableOpacity
                  style={[
                    styles.driverButton,
                    driverType === 'Daily Driver' && styles.driverButtonActive
                  ]}
                  onPress={() => setDriverType('Daily Driver')}
                >
                  <Text
                    style={[
                      styles.driverTitle,
                      driverType === 'Daily Driver' && styles.driverTitleActive
                    ]}
                  >
                    Standard
                  </Text>

                  <Text
                    style={[
                      styles.driverSubtitle,
                      driverType === 'Daily Driver' && styles.driverSubtitleActive
                    ]}
                  >
                    Hourly/Daily
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.driverButton,
                    driverType === 'Weekly Driver' && styles.driverButtonActive
                  ]}
                  onPress={() => setDriverType('Weekly Driver')}
                >
                  <Text
                    style={[
                      styles.driverTitle,
                      driverType === 'Weekly Driver' && styles.driverTitleActive
                    ]}
                  >
                    Weekly
                  </Text>

                  <Text
                    style={[
                      styles.driverSubtitle,
                      driverType === 'Weekly Driver' && styles.driverSubtitleActive
                    ]}
                  >
                    Short Term
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.driverButton,
                    driverType === 'Monthly Driver' && styles.driverButtonActive
                  ]}
                  onPress={() => setDriverType('Monthly Driver')}
                >
                  <Text
                    style={[
                      styles.driverTitle,
                      driverType === 'Monthly Driver' && styles.driverTitleActive
                    ]}
                  >
                    Monthly
                  </Text>

                  <Text
                    style={[
                      styles.driverSubtitle,
                      driverType === 'Monthly Driver' && styles.driverSubtitleActive
                    ]}
                  >
                    Long Term
                  </Text>
                </TouchableOpacity>
              </View>

              {driverType === 'Daily Driver' && (
                <View style={styles.row}>
                  <TouchableOpacity
                    style={[
                      styles.tab,
                      serviceType === 'LOCAL_HOURLY' && styles.activeTab
                    ]}
                    onPress={() => {
                      setServiceType('LOCAL_HOURLY');
                      setTripType('One Way');
                      setDuration('4 Hrs');
                      resetForm();
                    }}
                  >
                    <Text style={[styles.tabText, serviceType === 'LOCAL_HOURLY' && styles.activeTabText]}>Local</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.tab,
                      serviceType === 'OUTSTATION' && styles.activeTab
                    ]}
                    onPress={() => {
                      setServiceType('OUTSTATION');
                      setTripType('One Way');
                      setDuration('8 Hrs'); // ✅ default like web
                      resetForm();
                    }}
                  >
                    <Text style={[styles.tabText, serviceType === 'OUTSTATION' && styles.activeTabText]}>Outstation</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* TRIP TYPE ONLY FOR LOCAL */}
              {driverType === 'Daily Driver' &&
                serviceType === 'LOCAL_HOURLY' && (
                  <View style={styles.row}>
                    <TouchableOpacity
                      style={[
                        styles.tab,
                        tripType === 'One Way' && styles.activeTab
                      ]}
                      onPress={() => setTripType('One Way')}
                    >
                      <Text style={[styles.tabText, tripType === 'One Way' && styles.activeTabText]}>One Way</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.tab,
                        tripType === 'Round Trip' && styles.activeTab
                      ]}
                      onPress={() => setTripType('Round Trip')}
                    >
                      <Text style={[styles.tabText, tripType === 'Round Trip' && styles.activeTabText]}>Round Trip</Text>
                    </TouchableOpacity>
                  </View>
                )}

              {/* LOCATION */}
              <View style={{ zIndex: 2 }}>
                <GooglePlacesAutocomplete
                  ref={fromRef}
                  placeholder="Pickup Location"
                  fetchDetails={true}
                  onPress={(data, details = null) => {
                    if (!details?.geometry?.location) {
                      showAlert('Error', 'Could not get location coordinates.');
                    }
                    setRouteDistance(null);
                    setRouteDuration(null);
                    setFrom({ description: data.description, location: details?.geometry?.location || null })
                  }}
                  onFail={() => undefined}
                  query={{
                    key: GOOGLE_MAPS_API_KEY,
                    language: 'en',
                    components: 'country:in'
                  }}
                  styles={{
                    textInput: [styles.input, { marginBottom: 0, color: '#000' }], // Added color for placeholder
                    container: { flex: 0, marginBottom: 5 },
                    listView: { backgroundColor: '#fff', elevation: 3, borderRadius: 8, position: 'absolute', top: 55, zIndex: 10, width: '100%' }
                  }}
                />

                <TouchableOpacity onPress={fetchMyLocation} style={{ marginTop: 10 }}>
                  <Text style={styles.locationBtn}>
                    📍 Use Current Location
                  </Text>
                </TouchableOpacity>
              </View>

              {showDropLocation && (
                <View style={{ zIndex: 1 }}>
                  <GooglePlacesAutocomplete
                    ref={toRef}
                    placeholder="Drop Location"
                    fetchDetails={true}
                    onPress={(data, details = null) => {
                      if (!details?.geometry?.location) {
                        showAlert('Error', 'Could not get location coordinates.');
                      }
                      setRouteDistance(null);
                      setRouteDuration(null);
                      setTo({ description: data.description, location: details?.geometry?.location || null })
                    }}
                    onFail={() => undefined}
                    query={{
                      key: GOOGLE_MAPS_API_KEY,
                      language: 'en',
                      components: 'country:in'
                    }}
                    styles={{
                      textInput: [styles.input, { marginBottom: 0 }],
                      container: { flex: 0, marginBottom: 15 },
                      listView: { backgroundColor: '#fff', elevation: 3, borderRadius: 8, position: 'absolute', top: 55, zIndex: 10, width: '100%' }
                    }}
                  />
                </View>
              )}

              {/* ✅ MAP PREVIEW */}
              {from.location && (
                <View style={styles.mapContainer}>
                  <MapView
                    ref={mapRef}
                    style={styles.map}
                    initialRegion={{
                      latitude: to.location ? (from.location.lat + to.location.lat) / 2 : from.location.lat,
                      longitude: to.location ? (from.location.lng + to.location.lng) / 2 : from.location.lng,
                      latitudeDelta: to.location ? Math.abs(from.location.lat - to.location.lat) * 1.5 + 0.02 : 0.05,
                      longitudeDelta: to.location ? Math.abs(from.location.lng - to.location.lng) * 1.5 + 0.02 : 0.05,
                    }}
                  >
                    {/* Pickup Marker */}
                    <Marker
                      coordinate={{
                        latitude: from.location.lat,
                        longitude: from.location.lng,
                      }}
                      title="Pickup"
                      pinColor="green"
                    />

                    {/* Drop-off Marker (only if 'to' location exists) */}
                    {to.location && (
                      <Marker
                        coordinate={{
                          latitude: to.location.lat,
                          longitude: to.location.lng,
                        }}
                        title="Drop"
                        pinColor="red"
                      />
                    )}

                    {/* Route Directions (only if both locations exist) */}
                    {to.location && (
                      <MapViewDirections
                        origin={{
                          latitude: from.location.lat,
                          longitude: from.location.lng,
                        }}
                        destination={{
                          latitude: to.location.lat,
                          longitude: to.location.lng,
                        }}
                        apikey={GOOGLE_MAPS_API_KEY}
                        strokeWidth={4}
                        strokeColor="black"
                        mode="DRIVING"
                        onReady={(result) => {
                          setRouteDistance(Math.round(result.distance));
                          setRouteDuration(Math.round(result.duration));
                          mapRef.current?.fitToCoordinates(result.coordinates, {
                            edgePadding: { top: 50, right: 50, bottom: 50, left: 50 },
                            animated: true,
                          });
                        }}
                        onError={() => {
                          setRouteDistance(null);
                          setRouteDuration(null);
                          showAlert('Directions Error', 'Could not draw the route. Please check your locations.');
                        }}
                      />
                    )}
                  </MapView>
                </View>
              )}

              {/* SCHEDULE */}
              

              {driverType === 'Daily Driver' && renderDropdown(
                'Choose Service',
                driverService,
                ['Acting Driver', 'Spare Driver', 'Temporary Driver', 'Valet/Wallet Parking', 'Daily Driver'],
                'driver',
                setDriverService
              )}
              {driverType !== 'Monthly Driver' && (serviceType === 'OUTSTATION' ? (
                renderDropdown(
                  'Select Trip Type',
                  tripType,
                  ['One Way', 'Round Trip'].filter(option => option !== tripType),
                  'tripTypeDropdown',
                  setTripType
                )
              ) : (
                renderDropdown(
                  'When do you need?',
                  whenNeeded,
                  ['Immediately', 'Schedule'].filter(option => option !== whenNeeded),
                  'when',
                  setWhenNeeded
                )
              ))}
              {driverType !== 'Monthly Driver' && <Text style={styles.sectionTitle}>Schedule Details</Text>}
              {driverType !== 'Monthly Driver' &&
                renderDropdown(
                  'Estimated Usage',
                  duration,
                  getUsageOptions().filter(option => option !== duration),
                  'duration',
                  setDuration
                )}

              {driverType === 'Monthly Driver' && (
                <>
                  {renderDropdown(
                    'Hours Per Day',
                    hoursPerDay,
                    ['8 Hours', '10 Hours', '12 Hours', '1 Day'].filter(option => option !== hoursPerDay),
                    'hoursPerDay',
                    value => {
                      setHoursPerDay(value);
                      if (value === '1 Day') {
                        setDaysPerWeek('12 Hours');
                      } else if (daysPerWeek === '12 Hours') {
                        setDaysPerWeek('6 Days');
                      }
                    }
                  )}
                  {renderDropdown(
                    'Days Per Week',
                    daysPerWeek,
                    hoursPerDay === '1 Day'
                      ? ['12 Hours']
                      : ['5 Days', '6 Days'].filter(option => option !== daysPerWeek),
                    'daysPerWeek',
                    setDaysPerWeek
                  )}
                </>
              )}

              {showScheduleFields && (
                <>
                  <Text style={styles.label}>
                    {serviceType === 'OUTSTATION' && tripType === 'Round Trip'
                      ? 'From Date & Time'
                      : 'Date & Time'}
                  </Text>
                  <View style={styles.dateTimeRow}>
                    <TouchableOpacity
                      style={styles.dateTimeBox}
                      onPress={() => {
                        setOpenDropdown(null);
                        setShowDatePicker(true);
                      }}
                    >
                      <Text style={styles.dateTimeText}>
                        {formatDateDisplay(date)}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.dateTimeBox, styles.timeBox]}
                      onPress={() => {
                        if (!date) {
                          showAlert(
                            'Select Date',
                            'Please select the date first.',
                            'warning'
                          );
                          return;
                        }
                        setOpenDropdown(null);
                        setShowTimeModal(true);
                      }}
                    >
                      <Text style={styles.dateTimeText}>
                        {time || 'Select time'}
                      </Text>
                      <Text style={styles.timeArrow}>▼</Text>
                    </TouchableOpacity>
                  </View>

                  {showDatePicker && (
                    <DateTimePicker
                      value={dateObj}
                      mode="date"
                      display="default"
                      onChange={onChangeDate}
                      minimumDate={new Date()}
                    />
                  )}

                  {serviceType === 'OUTSTATION' && tripType === 'Round Trip' && (
                    <>
                      <Text style={[styles.label, { marginTop: 5 }]}>To Date & Time (Return)</Text>
                      <View style={styles.dateTimeRow}>
                        <TouchableOpacity
                          style={styles.dateTimeBox}
                          onPress={() => {
                            setOpenDropdown(null);
                            setShowReturnDatePicker(true);
                          }}
                        >
                          <Text style={styles.dateTimeText}>
                            {formatDateDisplay(returnDate)}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          style={[styles.dateTimeBox, styles.timeBox]}
                          onPress={() => {
                            if (!returnDate) {
                              showAlert(
                                'Select Date',
                                'Please select the return date first.',
                                'warning'
                              );
                              return;
                            }
                            setOpenDropdown(null);
                            setShowReturnTimeModal(true);
                          }}
                        >
                          <Text style={styles.dateTimeText}>
                            {returnTime || 'Select time'}
                          </Text>
                          <Text style={styles.timeArrow}>▼</Text>
                        </TouchableOpacity>
                      </View>

                      {showReturnDatePicker && (
                        <DateTimePicker
                          value={returnDateObj}
                          mode="date"
                          display="default"
                          onChange={onChangeReturnDate}
                          minimumDate={dateObj > new Date() ? dateObj : new Date()}
                        />
                      )}
                    </>
                  )}
                </>
              )}

              {/* WEB-STYLE VEHICLE SELECTOR */}
              <View style={styles.vehicleSection}>
                <View style={styles.vehicleHeader}>
                  <Text style={styles.vehicleLabel}>CAR TYPE</Text>
                  <View style={styles.transmissionGroup}>
                    {['Manual', 'Automatic', 'Both'].map(type => (
                      <TouchableOpacity
                        key={type}
                        style={[styles.transmissionButton, carType === type && styles.transmissionActive]}
                        onPress={() => setCarType(type)}
                      >
                        <Text style={[styles.transmissionText, carType === type && styles.transmissionActiveText]}>
                          {type}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={styles.vehicleGrid}>
                  {[
                    { name: 'Hatchback', models: 'Swift, i20' },
                    { name: 'Sedan', models: 'Dzire, City' },
                    { name: 'SUV', models: 'Creta, Thar' },
                    { name: 'MPV', models: 'Innova, XL6' },
                  ].map(item => {
                    const selected = vehicleType === item.name;
                    return (
                      <TouchableOpacity
                        key={item.name}
                        activeOpacity={0.8}
                        style={[styles.vehicleCard, selected && styles.vehicleCardSelected]}
                        onPress={() => setVehicleType(item.name)}
                      >
                        <View style={styles.vehicleImage}>
                          <Ionicons name="car-sport" size={35} color="#444" />
                        </View>
                        {selected && (
                          <View style={styles.vehicleCheck}>
                            <Ionicons name="checkmark" size={11} color="#fff" />
                          </View>
                        )}
                        <Text style={styles.vehicleName}>{item.name}</Text>
                        <Text style={styles.vehicleModels}>{item.models}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              {/* ROUTE DISTANCE & TRAVEL TIME */}
              {driverType !== 'Monthly Driver' &&
                routeDistance !== null &&
                routeDuration !== null &&
                from.location &&
                to.location && (
                  <View style={styles.routeInfoCard}>
                    <View style={styles.routeInfoRow}>
                      <View style={styles.routeIconCircle}>
                        <Ionicons name="trending-up" size={22} color="#fff" />
                      </View>
                      <View style={styles.routeInfoContent}>
                        <Text style={styles.routeDistanceText}>{routeDistance} km</Text>
                        <Text style={styles.routeDurationText}>
                          {Math.floor(routeDuration / 60)}h {routeDuration % 60}m
                          {' • '}
                          {duration}
                          {tripType === 'Round Trip' ? ' (Round trip)' : ''}
                        </Text>
                      </View>
                    </View>
                  </View>
                )}

              {/* FARE */}
              {driverType === 'Monthly Driver' ? (
                <View style={styles.fareCard}>
                  <Text style={styles.fareTitle}>
                    {isMonthlyOutstation ? 'Outstation Estimate' : 'Monthly Charges'}
                  </Text>
                  {isMonthlyOutstation && estimateLoading ? (
                    <ActivityIndicator />
                  ) : (
                    <Text style={styles.price}>{displayedAmountText}</Text>
                  )}
                  <Text style={styles.packageText}>
                    {isMonthlyOutstation
                      ? `${pricing?.description || duration} • ${routeDistance ?? '--'} km`
                      : `${vehicleType} • ${hoursPerDay === '1 Day' ? '1 Day (12 Hrs)' : `${hoursPerDay} /day`} • ${daysPerWeek === '12 Hours' ? '12 Hours' : `${daysPerWeek}/week`}`}
                  </Text>
                  <View style={styles.divider} />
                  <Text style={[styles.extraText, { color: 'red' }]}>
                    {isMonthlyOutstation
                      ? `Extra Per Hour: Rs. ${pricing?.displayExtraPerHour ?? pricing?.extraPerHour ?? 0}/-`
                      : `Extra Per Hour: Rs. ${monthlyExtraPerHour}/-`}
                  </Text>
                </View>
              ) : (
                !(serviceType === 'OUTSTATION' && !estimate) && (
                  <View style={styles.fareCard}>
                    <Text style={styles.fareTitle}>Estimated fare</Text>
                  
                    {estimateLoading ? (
                      <ActivityIndicator />
                    ) : (
                      <>
                        <Text style={styles.price}>₹{estimate ?? 0}</Text>
                  
                        {pricing && (
                          <>
                            <Text style={styles.packageText}>
                              {pricing.description || `${pricing.hours || parseInt(duration)} Hour Package`}
                            </Text>
                  
                            <View style={styles.divider} />
                  
                            <Text style={styles.extraText}>
                              EXTRA PER HOUR: RS.{pricing.displayExtraPerHour ?? pricing.extraPerHour}/-
                            </Text>
                  
                            <TouchableOpacity style={styles.moreInfoBtn} onPress={() => setShowChargesModal(true)}>
                              <Ionicons name="information-circle-outline" size={16} color="#0066cc" />
                              <Text style={styles.moreText}>More charges apply</Text>
                              <Ionicons name="chevron-forward" size={16} color="#0066cc" />
                            </TouchableOpacity>
                          </>
                        )}
                      </>
                    )}
                  </View>
                )
              )}

              {/* TERMS */}
              <View style={styles.checkboxRow}>
                <TouchableOpacity onPress={() => setAgree(!agree)}>
                  <View style={[styles.checkbox, agree && styles.checked]}>
                    {agree && <Text style={styles.checkmark}>✔</Text>}
                  </View>
                </TouchableOpacity>
                <Text>
                  I agree to the {' '}
                  <Text style={styles.link} onPress={() => setShowTerms(true)}>
                    Terms & Conditions
                  </Text>
                </Text>
              </View>
            </>
          }
        />

        {/* BUTTON */}
        <View style={styles.bottomContainer}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryVehicle}>{vehicleType.toUpperCase()}</Text>
            <Text style={styles.summaryDot}> • </Text>
            <Text style={styles.summaryDuration}>
              {driverType === 'Monthly Driver'
                ? isMonthlyOutstation
                  ? `${routeDistance ?? '--'} km • ${duration}`
                  : `${hoursPerDay === '1 Day' ? '12h' : `${hoursPerDay.replace(' Hours', '')}/day`}, ${daysPerWeek === '12 Hours' ? '12h' : `${daysPerWeek.replace(' Days', '')}d/w`}`
                : duration}
            </Text>
            <Text style={styles.summaryTotal}>
              Total: {displayedAmountText}
            </Text>
          </View>
          <TouchableOpacity
            style={[
              styles.button,
              (!isFormValid || loading || (isMonthlyOutstation && (estimate === null || estimateLoading))) && styles.disabledButton
            ]}
            onPress={() => setShowPaymentModal(true)}
            disabled={!isFormValid || loading || (isMonthlyOutstation && (estimate === null || estimateLoading))}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>
                Request Driver • {displayedAmountText}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        {showOutstationModal && (
          <View style={styles.outstationModalOverlay}>
            <View style={styles.outstationModalCard}>
              <View style={styles.outstationModalHeader}>
                <View style={styles.outstationModalIcon}>
                  <Ionicons name="navigate-outline" size={24} color="#0B192C" />
                </View>
                <TouchableOpacity
                  accessibilityLabel="Close Outstation prompt"
                  onPress={() => setShowOutstationModal(false)}
                  style={styles.outstationCloseButton}
                >
                  <Ionicons name="close" size={22} color="#667085" />
                </TouchableOpacity>
              </View>

              <Text style={styles.outstationModalTitle}>Switch to Outstation?</Text>
              <Text style={styles.outstationModalDescription}>
                Your trip is <Text style={styles.outstationDistance}>{routeDistance} km</Text>. Local Hourly covers up to 40 km, so this trip needs an Outstation package.
              </Text>

              <View style={styles.outstationRouteCard}>
                <View style={styles.outstationRouteRow}>
                  <Ionicons name="location-outline" size={20} color="#16A36A" />
                  <View style={styles.outstationRouteText}>
                    <Text style={styles.outstationRouteLabel}>FROM</Text>
                    <Text style={styles.outstationRoutePlace}>{from.description.split(',')[0].trim()}</Text>
                  </View>
                </View>
                <View style={styles.outstationRouteDivider} />
                <View style={styles.outstationRouteRow}>
                  <Ionicons name="flag-outline" size={20} color="#E5484D" />
                  <View style={styles.outstationRouteText}>
                    <Text style={styles.outstationRouteLabel}>TO</Text>
                    <Text style={styles.outstationRoutePlace}>{to.description.split(',')[0].trim()}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.outstationNote}>
                <Ionicons name="information-circle-outline" size={18} color="#475467" />
                <Text style={styles.outstationNoteText}>
                  Pickup and drop are kept automatically - no need to re-enter them.
                </Text>
              </View>

              <View style={styles.outstationModalActions}>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => setShowOutstationModal(false)}
                  style={styles.outstationCancelButton}
                >
                  <Text style={styles.outstationCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => {
                    setShowOutstationModal(false);
                    setServiceType('OUTSTATION');
                  }}
                  style={styles.outstationConfirmButton}
                >
                  <Text style={styles.outstationConfirmText}>Switch to Outstation</Text>
                  <Ionicons name="arrow-forward" size={17} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {showPaymentModal && (
          <View style={styles.modalOverlay}>
            <View style={styles.paymentBox}>
              <Text style={styles.paymentTitle}>Select Payment Method</Text>
              <Text style={styles.paymentSubtitle}>Choose how you want to pay</Text>

              <TouchableOpacity
                accessibilityRole="button"
                style={styles.razorpayPaymentButton}
                onPress={() => showAlert(
                  'Razorpay coming soon',
                  'Online payments are not set up in the mobile app yet. Please choose Cash for now.',
                  'info'
                )}
              >
                <Ionicons name="card-outline" size={23} color="#fff" />
                <Text style={styles.paymentButtonText}>Pay Online (Razorpay)</Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                style={styles.cashPaymentButton}
                onPress={() => handleBook('CASH')}
              >
                <Ionicons name="cash-outline" size={23} color="#fff" />
                <Text style={styles.paymentButtonText}>Cash</Text>
              </TouchableOpacity>

              <TouchableOpacity
                accessibilityRole="button"
                style={styles.paymentCancelButton}
                onPress={() => setShowPaymentModal(false)}
              >
                <Text style={styles.paymentCancelText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {showTimeModal && (
          <View style={styles.timeModalOverlay}>
            <View style={styles.timeModalBox}>
              <View style={styles.timeModalHeader}>
                <Text style={styles.timeModalTitle}>Select Time</Text>
                <TouchableOpacity onPress={() => setShowTimeModal(false)}>
                  <Text style={styles.closeBtn}>✕</Text>
                </TouchableOpacity>
              </View>
              <FlatList
                data={getAvailableTimeSlots()}
                keyExtractor={(item) => `from-${item}`}
                showsVerticalScrollIndicator
                nestedScrollEnabled
                style={styles.timeList}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.timeItem,
                      time === item && styles.timeItemSelected,
                    ]}
                    onPress={() => {
                      setTime(item);
                      setShowTimeModal(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.timeItemText,
                        time === item && styles.timeItemTextSelected,
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          </View>
        )}

        {showReturnTimeModal && (
          <View style={styles.timeModalOverlay}>
            <View style={styles.timeModalBox}>
              <View style={styles.timeModalHeader}>
                <Text style={styles.timeModalTitle}>Select Return Time</Text>
                <TouchableOpacity onPress={() => setShowReturnTimeModal(false)}>
                  <Text style={styles.closeBtn}>✕</Text>
                </TouchableOpacity>
              </View>
              <FlatList
                data={getReturnTimeSlots()}
                keyExtractor={(item) => `return-${item}`}
                showsVerticalScrollIndicator
                nestedScrollEnabled
                style={styles.timeList}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[
                      styles.timeItem,
                      returnTime === item && styles.timeItemSelected,
                    ]}
                    onPress={() => {
                      setReturnTime(item);
                      setShowReturnTimeModal(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.timeItemText,
                        returnTime === item && styles.timeItemTextSelected,
                      ]}
                    >
                      {item}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          </View>
        )}

        <CustomAlert
          visible={alert.visible}
          title={alert.title}
          message={alert.message}
          type={alert.type}
          onConfirm={() => setAlert(prev => ({ ...prev, visible: false }))}
        />

        <CustomAlert
          visible={bookingSuccessVisible}
          title="Booking Confirmed!"
          message="Your booking request has been sent to drivers."
          type="success"
          confirmText="View Trips"
          onConfirm={() => {
            setBookingSuccessVisible(false);
            if (onBookingSuccess) onBookingSuccess();
          }}
        />

        <TermsAndConditionsModal
          isOpen={showTerms}
          onClose={() => setShowTerms(false)}
        />

        {showChargesModal && (
          <View style={styles.modalOverlay}>
            <View style={styles.modalBox}>
              
              {/* HEADER */}
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Additional Charges</Text>
                <TouchableOpacity onPress={() => setShowChargesModal(false)}>
                  <Text style={styles.closeBtn}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* CONTENT */}
              <Text style={styles.modalText}>
                • Extra Pay for One Way Drop Return Ticket
                {'\n'}• Food Extra
                {'\n'}• Staying Accommodation (Not Mandatory)
              </Text>
            </View>
          </View>
        )}
      </View>
    );
  };

  export default BookScreen;

  const styles = StyleSheet.create({
    container: { paddingHorizontal: 20, paddingBottom: 20, paddingTop: 10 },

    row: { flexDirection: 'row', gap: 10, marginBottom: 15 },

    driverTypeRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 15,
    },

    driverButton: {
      flex: 1,
      marginHorizontal: 3,
      borderRadius: 10,
      borderWidth: 1,
      borderColor: '#ddd',
      backgroundColor: '#fff',
      paddingVertical: 8,
      paddingHorizontal: 4,
      alignItems: 'center',
    },

    driverButtonActive: {
      backgroundColor: '#000',
      borderColor: '#000',
    },

    driverTitle: {
      fontSize: 15,
      fontWeight: '700',
      color: '#222',
    },

    driverTitleActive: {
      color: '#fff',
    },

    driverSubtitle: {
      fontSize: 10,
      color: '#777',
      marginTop: 2,
    },

    driverSubtitleActive: {
      color: '#ddd',
    },

    tab: {
      flex: 1,
      padding: 12,
      backgroundColor: '#eee',
      borderRadius: 10,
      alignItems: 'center'
    },

    activeTab: { backgroundColor: '#000' },

    tabText: { color: '#999', fontWeight: '600' }, // Reduced boldness for inactive tabs and set placeholder color
    activeTabText: { color: '#fff' }, // Added for active tab text color

    input: {
      backgroundColor: '#eee',
      padding: 15,
      borderRadius: 10,
      marginBottom: 10
    },

    label: { fontWeight: 'bold', marginBottom: 5 },

    sectionTitle: {
      fontSize: 16,
      fontWeight: 'bold',
      marginVertical: 10
    },

    dropdownWrapper: {
      position: 'relative',
      marginBottom: 15,
      zIndex: 1,
    },

    dropdownWrapperOpen: {
      zIndex: 3000,
      elevation: 3000,
    },

    dropdownBox: {
      backgroundColor: '#eee',
      height: 58,
      paddingHorizontal: 15,
      borderRadius: 10,
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },

    dropdownValue: {
      fontSize: 16,
      color: '#222',
    },

    dropdownArrow: {
      fontSize: 16,
      color: '#000',
    },

    dropdownList: {
      position: 'absolute',
      top: 63,
      left: 0,
      right: 0,
      backgroundColor: '#fff',
      borderRadius: 10,
      maxHeight: 300,
      zIndex: 1000,
      elevation: 1000,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.2,
      shadowRadius: 5,
    },

    dropdownListAbove: {
      top: undefined,
      bottom: 63,
    },

    dropdownScroll: {
      maxHeight: 300,
    },

    dropdownItem: {
      paddingHorizontal: 15,
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: '#eee',
    },

    selectedDropdownItem: {
      backgroundColor: '#f0f0f0',
    },

    dropdownItemText: {
      fontSize: 16,
      color: '#222',
    },

    noSlotsText: {
      padding: 15,
      color: '#999',
    },

    dateTimeRow: {
      flexDirection: 'row',
      gap: 10,
      marginBottom: 15,
      alignItems: 'flex-start',
      zIndex: 1000,
      elevation: 1000,
    },
    dateTimeRowOpen: {
      zIndex: 2000,
      elevation: 2000,
    },
    dateTimeBox: {
      flex: 1,
      height: 58,
      backgroundColor: '#eee',
      paddingHorizontal: 15,
      borderRadius: 10,
      justifyContent: 'center',
    },
    timeBox: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    timeArrow: {
      fontSize: 14,
      color: '#666',
      marginLeft: 5,
    },
    dateTimeTimeContainer: {
      flex: 1,
      zIndex: 1000,
      elevation: 1000,
    },
    dateTimeText: {
      fontSize: 16,
      color: '#222',
    },

    fareCard: {
      backgroundColor: '#e6f5f1',
      padding: 15,
      borderRadius: 10,
      marginBottom: 15
    },

    routeInfoCard: {
      backgroundColor: '#f8f8f8',
      borderRadius: 16,
      padding: 15,
      marginBottom: 15,
    },
    routeInfoRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    routeIconCircle: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: '#000',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 12,
    },
    routeInfoContent: {
      flex: 1,
    },
    routeDistanceText: {
      fontSize: 24,
      fontWeight: '700',
      color: '#111',
    },
    routeDurationText: {
      fontSize: 12,
      color: '#777',
      marginTop: 2,
    },

    fareTitle: { fontSize: 14, color: '#666', marginBottom: 5 },
    packageText: { fontSize: 12, color: '#555', marginTop: 5 },
    divider: { height: 1, backgroundColor: '#cceae3', marginVertical: 10 },
    extraText: { fontSize: 12, fontWeight: 'bold', color: '#333', marginBottom: 5 },
    moreInfoBtn: { flexDirection: 'row', alignItems: 'center', marginTop: 5, gap: 4 },
    moreText: { fontSize: 12, color: '#0066cc' },

    price: { fontSize: 24, fontWeight: 'bold' },

    checkboxRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10
    },

    checkbox: {
      width: 22,
      height: 22,
      borderWidth: 1,
      borderColor: '#000',
      borderRadius: 4,
      justifyContent: 'center',
      alignItems: 'center',
    },

    checked: { 
      backgroundColor: '#0066cc',
      borderColor: '#0066cc' 
    },

    checkmark: { color: '#fff', fontSize: 14, fontWeight: 'bold' },

    link: {
      color: '#0066cc',
      textDecorationLine: 'underline'
    },

    button: {
      backgroundColor: '#000',
      padding: 15,
      borderRadius: 10,
      alignItems: 'center'
    },

    disabledButton: { backgroundColor: '#ccc' },

    buttonText: { color: '#fff', fontWeight: 'bold' },

    bottomContainer: {
      paddingHorizontal: 15,
      paddingBottom: 15,
      paddingTop: 10,
      backgroundColor: '#fff',
      borderTopWidth: 1,
      borderTopColor: '#eee'
    },
    summaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 10,
    },
    summaryVehicle: { fontSize: 13, fontWeight: '700', color: '#111' },
    summaryDot: { fontSize: 13, color: '#888' },
    summaryDuration: { fontSize: 13, color: '#555' },
    summaryTotal: { marginLeft: 'auto', fontSize: 13, fontWeight: '700', color: '#111' },

    locationBtn: {
      color: '#0066cc',
      marginBottom: 10,
      fontWeight: 'bold'
    },

    modalOverlay: {
      position: 'absolute',
      top: 0, bottom: 0, left: 0, right: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 1000,
      elevation: 1000
    },
    modalBox: {
      width: '85%',
      backgroundColor: '#fff',
      borderRadius: 12,
      padding: 20
    },
    modalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 15
    },
    modalTitle: { fontSize: 16, fontWeight: 'bold' },
    closeBtn: { fontSize: 20, color: '#999', paddingHorizontal: 5 },
    modalText: { fontSize: 14, color: '#444', lineHeight: 22 },

    outstationModalOverlay: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: 'rgba(16, 24, 40, 0.58)',
      justifyContent: 'center',
      alignItems: 'center',
      padding: 20,
      zIndex: 1000000,
      elevation: 1000000,
    },
    outstationModalCard: {
      width: '100%',
      maxWidth: 390,
      backgroundColor: '#fff',
      borderRadius: 18,
      padding: 18,
      shadowColor: '#101828',
      shadowOffset: { width: 0, height: 12 },
      shadowOpacity: 0.2,
      shadowRadius: 24,
      elevation: 24,
    },
    outstationModalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 12,
    },
    outstationModalIcon: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: '#EEF4FF',
      justifyContent: 'center',
      alignItems: 'center',
    },
    outstationCloseButton: {
      width: 32,
      height: 32,
      borderRadius: 16,
      backgroundColor: '#F2F4F7',
      justifyContent: 'center',
      alignItems: 'center',
    },
    outstationModalTitle: {
      fontSize: 20,
      fontWeight: '700',
      color: '#101828',
      marginBottom: 6,
    },
    outstationModalDescription: {
      fontSize: 13,
      lineHeight: 19,
      color: '#667085',
      marginBottom: 14,
    },
    outstationDistance: {
      fontWeight: '700',
      color: '#101828',
    },
    outstationRouteCard: {
      backgroundColor: '#F8FAFC',
      borderWidth: 1,
      borderColor: '#EAECF0',
      borderRadius: 12,
      padding: 12,
      marginBottom: 12,
    },
    outstationRouteRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    outstationRouteText: {
      flex: 1,
    },
    outstationRouteLabel: {
      fontSize: 10,
      fontWeight: '700',
      letterSpacing: 0.8,
      color: '#98A2B3',
      marginBottom: 3,
    },
    outstationRoutePlace: {
      fontSize: 15,
      fontWeight: '600',
      color: '#101828',
    },
    outstationRouteDivider: {
      height: 1,
      backgroundColor: '#EAECF0',
      marginVertical: 10,
      marginLeft: 32,
    },
    outstationNote: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
      marginBottom: 16,
    },
    outstationNoteText: {
      flex: 1,
      fontSize: 12,
      lineHeight: 18,
      color: '#475467',
    },
    outstationModalActions: {
      flexDirection: 'row',
      gap: 8,
    },
    outstationCancelButton: {
      flex: 1,
      minHeight: 44,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 12,
      borderWidth: 1,
      borderColor: '#D0D5DD',
      backgroundColor: '#fff',
    },
    outstationCancelText: {
      fontSize: 13,
      fontWeight: '600',
      color: '#344054',
    },
    outstationConfirmButton: {
      flex: 1.5,
      minHeight: 44,
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 6,
      borderRadius: 12,
      backgroundColor: '#0B192C',
    },
    outstationConfirmText: {
      fontSize: 12,
      fontWeight: '700',
      color: '#fff',
    },

    paymentBox: {
      width: '90%',
      maxWidth: 380,
      backgroundColor: '#fff',
      borderRadius: 16,
      padding: 24,
      alignItems: 'stretch',
      shadowColor: '#101828',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.2,
      shadowRadius: 16,
      elevation: 16,
    },
    paymentTitle: { fontSize: 20, fontWeight: '700', color: '#101828', marginBottom: 4 },
    paymentSubtitle: { fontSize: 14, color: '#667085', marginBottom: 20 },
    razorpayPaymentButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      minHeight: 56,
      paddingHorizontal: 14,
      borderRadius: 12,
      backgroundColor: '#3B82F6',
      marginBottom: 12,
      shadowColor: '#2563EB',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 6,
      elevation: 4,
    },
    cashPaymentButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 10,
      minHeight: 56,
      paddingHorizontal: 14,
      borderRadius: 12,
      backgroundColor: '#22C55E',
      shadowColor: '#16A34A',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.2,
      shadowRadius: 6,
      elevation: 4,
    },
    paymentButtonText: {
      color: '#fff',
      fontWeight: '700',
      fontSize: 16,
    },
    paymentCancelButton: {
      alignItems: 'center',
      paddingVertical: 10,
      marginTop: 8,
    },
    paymentCancelText: {
      color: '#667085',
      fontSize: 14,
      fontWeight: '600',
    },
    timeModalOverlay: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
      backgroundColor: 'rgba(0,0,0,0.5)',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 99999,
      elevation: 99999,
    },
    timeModalBox: {
      width: '85%',
      maxHeight: '75%',
      backgroundColor: '#fff',
      borderRadius: 16,
      overflow: 'hidden',
      elevation: 20,
    },
    timeModalHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 18,
      paddingVertical: 16,
      borderBottomWidth: 1,
      borderBottomColor: '#eee',
    },
    timeModalTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: '#111',
    },
    timeList: {
      maxHeight: 500,
    },
    timeItem: {
      paddingVertical: 15,
      paddingHorizontal: 20,
      borderBottomWidth: 1,
      borderBottomColor: '#eee',
      backgroundColor: '#fff',
    },
    timeItemSelected: {
      backgroundColor: '#000',
    },
    timeItemText: {
      fontSize: 16,
      color: '#222',
    },
    timeItemTextSelected: {
      color: '#fff',
      fontWeight: '700',
    },
    mapContainer: {
      height: 250,
      width: '100%',
      marginBottom: 15,
      borderRadius: 12,
      overflow: 'hidden',
    },
    map: {
      flex: 1,
    },

    vehicleSection: { marginBottom: 16 },
    vehicleHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
    vehicleLabel: { fontSize: 11, fontWeight: '700', color: '#667085' },
    transmissionGroup: { flexDirection: 'row', backgroundColor: '#f1f2f4', borderRadius: 9, padding: 3 },
    transmissionButton: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 6 },
    transmissionActive: { backgroundColor: '#0B192C' },
    transmissionText: { fontSize: 10, color: '#667085', fontWeight: '600' },
    transmissionActiveText: { color: '#fff' },
    vehicleGrid: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
    vehicleCard: {
      flex: 1,
      minWidth: 0,
      backgroundColor: '#fff',
      borderWidth: 1,
      borderColor: '#e5e7eb',
      borderRadius: 14,
      paddingVertical: 8,
      paddingHorizontal: 2,
      alignItems: 'center',
      position: 'relative',
    },
    vehicleCardSelected: { backgroundColor: '#eff6ff', borderColor: '#0B192C', borderWidth: 1.3 },
    vehicleImage: { height: 43, justifyContent: 'center', alignItems: 'center' },
    vehicleCheck: {
      position: 'absolute',
      top: 5,
      right: 5,
      width: 15,
      height: 15,
      borderRadius: 8,
      backgroundColor: '#0B192C',
      alignItems: 'center',
      justifyContent: 'center',
    },
    vehicleName: { fontSize: 10, fontWeight: '700', color: '#111827', marginTop: 4 },
    vehicleModels: { fontSize: 8, color: '#98a2b3', marginTop: 3, textAlign: 'center' },
  });