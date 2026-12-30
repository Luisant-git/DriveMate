import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { postJob, getMyJobs, sendOTP, verifyJobOTP } from '../api/jobApi';
import CustomAlert from '../components/CustomAlert';
import TermsAndConditionsModal from './TermsAndConditionsModal';
import JOB_ROLE_OPTIONS from '../constants/jobRoleOptions';
import { Ionicons } from '@expo/vector-icons';

/**
 * Customer Hiring screen.
 * Field names and API payload follow the web CustomerPortal job-requirements module:
 * title, company, city, localities, category, role, jobType, experienceMin/Max,
 * salaryMin/Max, description, contactPhone, whatsappNumber, alternateMobile,
 * showContact, remoteWork and termsAccepted.
 */

const JOB_TYPES = [
  'Full Time Jobs',
  'Part Time Jobs',
  'Work From Home',
  'Internships',
  'Work Abroad',
];

const REMOTE_OPTIONS = ['Yes', 'No', 'Partially'];

const CITY_OPTIONS = [
  'Agartala', 'Agra', 'Ahmedabad', 'Ahmednagar', 'Aizawl', 'Ajmer', 'Akola', 'Aligarh',
  'Alwar', 'Ambala', 'Amravati', 'Amritsar', 'Anand', 'Anantapur', 'Asansol', 'Aurangabad',
  'Bareilly', 'Belagavi', 'Bellary', 'Bengaluru', 'Bhagalpur', 'Bharatpur', 'Bhavnagar',
  'Bhilai', 'Bhilwara', 'Bhopal', 'Bhubaneswar', 'Bidar', 'Bihar Sharif', 'Bikaner',
  'Bilaspur', 'Bokaro', 'Chandigarh', 'Chandrapur', 'Chennai', 'Chittoor', 'Coimbatore',
  'Cuttack', 'Darbhanga', 'Davanagere',
];

const LOCALITY_OPTIONS = [
  'Kaman Chowmuhani',
  'Banamalipur',
  'Ramnagar',
  'Kunjaban',
  'Money Bagan',
];

const EXPERIENCE_OPTIONS = [
  { value: '', label: 'Select Exp..' },
  { value: '0', label: 'Fresher' },
  { value: '1', label: '1 Year' },
  { value: '2', label: '2 Years' },
  { value: '3', label: '3 Years' },
  { value: '4', label: '4 Years' },
  { value: '5', label: '5 Years' },
  { value: '6', label: '6 Years' },
  { value: '7', label: '7 Years' },
  { value: '8', label: '8 Years' },
  { value: '9', label: '9 Years' },
  { value: '10', label: '10+ Years' },
];

const STATUS_META: Record<string, { label: string; color: string; bg: string; note: string }> = {
  PENDING: {
    label: 'PENDING APPROVAL',
    color: '#92400e',
    bg: '#fef3c7',
    note: 'Waiting for admin approval before going live.',
  },
  ACTIVE: {
    label: 'APPROVED · ACTIVE',
    color: '#166534',
    bg: '#dcfce7',
    note: 'Approved by admin and visible to candidates.',
  },
  CLOSED: {
    label: 'CLOSED',
    color: '#4b5563',
    bg: '#f3f4f6',
    note: 'This job posting is closed and hidden from candidates.',
  },
  REJECTED: {
    label: 'REJECTED',
    color: '#b91c1c',
    bg: '#fee2e2',
    note: 'Rejected by admin. This posting is not visible to candidates.',
  },
};

const EMPTY_FORM = {
  title: '',
  jobType: 'Full Time Jobs',
  category: '',
  role: '',
  salaryMin: '',
  salaryMax: '',
  experienceMin: '',
  experienceMax: '',
  city: '',
  localities: [] as string[],
  description: '',
  company: '',
  contactPhone: '',
  whatsappNumber: '',
  alternateMobile: '',
  phoneSameAsWhatsapp: true,
  showContact: true,
  remoteWork: 'No',
  termsAccepted: false,
};

type AlertState = {
  visible: boolean;
  title: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
};

const MOBILE_NUMBER_PATTERN = /(?:\+?91[\s-]?)?[6-9]\d{9}/;
const MAX_COMPANY_NAME_LENGTH = 50;

const cleanPhone = (value: string) => value.replace(/\D/g, '').slice(0, 10);

const formatDate = (value?: string) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const formatSalary = (job: any) => {
  const min = job.salaryMin;
  const max = job.salaryMax;
  if (min != null && max != null) return `₹${Number(min).toLocaleString('en-IN')} – ₹${Number(max).toLocaleString('en-IN')}`;
  if (min != null) return `From ₹${Number(min).toLocaleString('en-IN')}`;
  if (max != null) return `Up to ₹${Number(max).toLocaleString('en-IN')}`;
  return 'Not disclosed';
};

const formatExperience = (job: any) => {
  const min = Number(job.experienceMin || 0);
  const max = Number(job.experienceMax || 0);
  if (min === 0 && max === 0) return 'Fresher';
  if (max > 0) return `${min}–${max} years`;
  return `${min}+ years`;
};

const HiringScreen = () => {
  const [showForm, setShowForm] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [showRolePicker, setShowRolePicker] = useState(false);
  const [experiencePickerField, setExperiencePickerField] = useState<
    'experienceMin' | 'experienceMax' | null
  >(null);
  const [showCityOptions, setShowCityOptions] = useState(false);
  const [showLocalityOptions, setShowLocalityOptions] = useState(false);
  const [roleSearch, setRoleSearch] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [jobs, setJobs] = useState<any[]>([]);
  const [expandedJobId, setExpandedJobId] = useState<string | null>(null);

  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpVerifiedPhone, setOtpVerifiedPhone] = useState('');
  const [otpLoading, setOtpLoading] = useState(false);

  const [alert, setAlert] = useState<AlertState>({
    visible: false,
    title: '',
    message: '',
    type: 'error',
  });

  const isPhoneVerified =
    otpVerifiedPhone.length === 10 && otpVerifiedPhone === form.contactPhone;

  const showAlert = (
    title: string,
    message: string,
    type: AlertState['type'] = 'error',
  ) => setAlert({ visible: true, title, message, type });

  const updateForm = <K extends keyof typeof EMPTY_FORM>(
    key: K,
    value: (typeof EMPTY_FORM)[K],
  ) => setForm(current => ({ ...current, [key]: value }));

  const fetchJobs = useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);
    try {
      const response = await getMyJobs();
      if (response?.success) {
        setJobs(Array.isArray(response.jobs) ? response.jobs : []);
      } else if (response?.jobs) {
        setJobs(Array.isArray(response.jobs) ? response.jobs : []);
      } else {
        setJobs([]);
      }
    } catch {
      showAlert('Unable to load jobs', 'Please try again.');
    } finally {
      if (showLoader) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchJobs(false);
    setRefreshing(false);
  };

  const addLocality = (locality: string) => {
    if (form.localities.length >= 5) {
      showAlert('Maximum reached', 'You can add up to 5 localities.', 'warning');
      return false;
    }
    if (form.localities.some(item => item.toLowerCase() === locality.toLowerCase())) {
      showAlert('Already added', 'This locality is already in the list.', 'warning');
      return false;
    }
    updateForm('localities', [...form.localities, locality]);
    return true;
  };

  const removeLocality = (value: string) => {
    updateForm('localities', form.localities.filter(item => item !== value));
  };

  const handleSendOTP = async () => {
    if (form.contactPhone.length !== 10) {
      showAlert('Invalid phone number', 'Enter a valid 10-digit contact phone number.', 'warning');
      return;
    }

    setOtpLoading(true);
    try {
      const response = await sendOTP(form.contactPhone);
      if (response?.success) {
        setOtpSent(true);
        setOtp('');
        setOtpVerifiedPhone('');
        showAlert('OTP sent', `OTP sent to +91 ${form.contactPhone} via WhatsApp.`, 'success');
      } else {
        showAlert('Unable to send OTP', response?.message || response?.error || 'Please try again.');
      }
    } catch (error) {
      showAlert('Unable to send OTP', 'Please try again.');
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (otp.length !== 6) {
      showAlert('Invalid OTP', 'Enter the 6-digit OTP.', 'warning');
      return;
    }

    setOtpLoading(true);
    try {
      const response = await verifyJobOTP(form.contactPhone, otp);
      if (response?.success) {
        setOtpVerifiedPhone(form.contactPhone);
        setOtpSent(false);
        setOtp('');
        showAlert('Verified', 'Phone number verified successfully.', 'success');
      } else {
        showAlert('Verification failed', response?.message || response?.error || 'Invalid OTP.');
      }
    } catch (error) {
      showAlert('Verification failed', 'Please try again.');
    } finally {
      setOtpLoading(false);
    }
  };

  const resetForm = () => {
    setForm(EMPTY_FORM);
    setOtp('');
    setOtpSent(false);
    setOtpVerifiedPhone('');
    setShowLocalityOptions(false);
  };

  const handleSubmit = async () => {
    if (form.company.length > MAX_COMPANY_NAME_LENGTH) {
      showAlert('Invalid company name', 'Company name cannot exceed 50 characters.', 'warning');
      return;
    }
    if (!form.title.trim()) {
      showAlert('Required', 'Please enter the job title.', 'warning');
      return;
    }
    if (!form.jobType) {
      showAlert('Required', 'Please select a job type.', 'warning');
      return;
    }
    if (!form.role.trim()) {
      showAlert('Required', 'Please enter or select the job role.', 'warning');
      return;
    }
    if (!form.salaryMin.trim()) {
      showAlert('Required', 'Please enter the minimum monthly salary.', 'warning');
      return;
    }
    if (!form.city.trim()) {
      showAlert('Required', 'Please enter the city.', 'warning');
      return;
    }
    if (form.localities.length === 0) {
      showAlert('Required', 'Please add at least one locality.', 'warning');
      return;
    }
    if (!form.description.trim()) {
      showAlert('Required', 'Please enter the job description.', 'warning');
      return;
    }
    if (MOBILE_NUMBER_PATTERN.test(form.description.replace(/[\s\-().]/g, ''))) {
      showAlert('Invalid description', 'Mobile numbers are not allowed in the job description.', 'warning');
      return;
    }
    if (form.contactPhone.length !== 10) {
      showAlert('Required', 'Enter a valid 10-digit recruiter phone number.', 'warning');
      return;
    }
    if (!isPhoneVerified) {
      showAlert('Phone verification required', 'Please verify the recruiter phone number with OTP.', 'warning');
      return;
    }
    if (!form.phoneSameAsWhatsapp && form.whatsappNumber.length !== 10) {
      showAlert('Invalid WhatsApp number', 'Enter a valid 10-digit WhatsApp number.', 'warning');
      return;
    }
    if (form.alternateMobile && form.alternateMobile.length !== 10) {
      showAlert('Invalid alternate number', 'Enter a valid 10-digit alternate number.', 'warning');
      return;
    }
    if (!form.termsAccepted) {
      showAlert('Terms required', 'Please accept the Terms & Conditions.', 'warning');
      return;
    }

    const payload = {
      title: form.title.trim(),
      company: form.company.trim(),
      city: form.city.trim(),
      localities: form.localities,
      description: form.description.trim(),
      contactPhone: form.contactPhone,
      whatsappNumber: form.phoneSameAsWhatsapp ? form.contactPhone : form.whatsappNumber,
      alternateMobile: form.alternateMobile || '',
      jobType: form.jobType,
      category: form.category || 'Other',
      role: form.role.trim(),
      experienceMin: Number.parseInt(form.experienceMin, 10) || 0,
      experienceMax: Number.parseInt(form.experienceMax, 10) || 0,
      salaryMin: form.salaryMin ? Number.parseFloat(form.salaryMin) : null,
      salaryMax: form.salaryMax ? Number.parseFloat(form.salaryMax) : null,
      remoteWork: form.remoteWork,
      showContact: form.showContact,
      termsAccepted: form.termsAccepted,
    };

    setSubmitting(true);
    try {
      const response = await postJob(payload);
      if (response?.success) {
        if (response.job?.id) {
          setExpandedJobId(String(response.job.id));
        }
        showAlert('Job submitted', response.message || 'Job submitted for admin approval!', 'success');
        resetForm();
        setShowForm(false);
        await fetchJobs(false);
      } else {
        const message = response?.message || response?.error || 'Failed to post job.';
        if (message.toLowerCase().includes('verify the phone')) {
          setOtpVerifiedPhone('');
        }
        showAlert('Unable to post job', message);
      }
    } catch (error) {
      showAlert('Unable to post job', 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const statusSummary = useMemo(() => {
    return jobs.reduce(
      (summary, job) => {
        const status = String(job.status || '').toUpperCase();
        if (status === 'ACTIVE') summary.active += 1;
        if (status === 'PENDING') summary.pending += 1;
        return summary;
      },
      { active: 0, pending: 0 },
    );
  }, [jobs]);

  const renderJobTypeOptions = () => (
    <View style={styles.optionList}>
      {JOB_TYPES.map(option => {
        const selected = form.jobType === option;
        return (
          <TouchableOpacity
            key={option}
            style={[styles.optionRow, selected && styles.optionRowSelected]}
            onPress={() => updateForm('jobType', option)}
            activeOpacity={0.8}
          >
            <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
              {selected ? <View style={styles.radioInner} /> : null}
            </View>
            <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{option}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );

  const closeRolePicker = () => {
    setShowRolePicker(false);
    setRoleSearch('');
  };

  const getExperienceLabel = (value: string) =>
    EXPERIENCE_OPTIONS.find(option => option.value === value)?.label || 'Select Exp..';

  const roleSearchTerm = roleSearch.trim().toLowerCase();
  const filteredRoleGroups = Object.entries(JOB_ROLE_OPTIONS)
    .map(([category, roles]) => ({
      category,
      roles: roles.filter(role =>
        !roleSearchTerm || `${category} ${role}`.toLowerCase().includes(roleSearchTerm),
      ),
    }))
    .filter(group => group.roles.length > 0);
  const citySearchTerm = form.city.trim().toLowerCase();
  const filteredCities = CITY_OPTIONS.filter(city =>
    !citySearchTerm || city.toLowerCase().includes(citySearchTerm),
  );

  const renderForm = () => (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.formScroll}
        contentContainerStyle={styles.formContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.formTopBar}>
          <TouchableOpacity onPress={() => setShowForm(false)} style={styles.backButton}>
            <Text style={styles.backButtonText}>‹  Back</Text>
          </TouchableOpacity>
          <View style={styles.formTopTitles}>
            <Text style={styles.eyebrow}>NEW POSTING</Text>
            <Text style={styles.formPageTitle}>Post a Job</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Job Details</Text>

          <FieldLabel text="Job Title" required />
          <TextInput
            style={styles.input}
            placeholder="Eg. Sales executives needed urgently for ..."
            placeholderTextColor="#98A2B3"
            maxLength={150}
            value={form.title}
            onChangeText={value => updateForm('title', value)}
          />
          <Text style={styles.counter}>{form.title.length}/150</Text>

          <FieldLabel text="Job Type" required />
          {renderJobTypeOptions()}

          <FieldLabel text="Role" required />
          <TouchableOpacity
            style={styles.roleSelector}
            onPress={() => setShowRolePicker(true)}
            activeOpacity={0.8}
          >
            <Text style={[styles.roleSelectorText, !form.role && styles.rolePlaceholder]}>
              {form.role || 'Select job role / designation'}
            </Text>
            <Text style={styles.roleSelectorArrow}>▼</Text>
          </TouchableOpacity>

          <FieldLabel text="Monthly Salary" required />
          <View style={styles.twoColumns}>
            <View style={styles.flex}>
              <Text style={styles.subLabel}>Minimum (₹)</Text>
              <TextInput
                style={styles.input}
                placeholder="Min salary"
                placeholderTextColor="#98A2B3"
                keyboardType="numeric"
                value={form.salaryMin}
                onChangeText={value => updateForm('salaryMin', value.replace(/[^\d.]/g, ''))}
              />
            </View>
            <View style={styles.flex}>
              <Text style={styles.subLabel}>Maximum (₹)</Text>
              <TextInput
                style={styles.input}
                placeholder="Max salary"
                placeholderTextColor="#98A2B3"
                keyboardType="numeric"
                value={form.salaryMax}
                onChangeText={value => updateForm('salaryMax', value.replace(/[^\d.]/g, ''))}
              />
            </View>
          </View>

          <FieldLabel text="Experience" />
          <View style={styles.twoColumns}>
            <View style={styles.flex}>
              <Text style={styles.subLabel}>Minimum (years)</Text>
              <TouchableOpacity
                style={styles.roleSelector}
                onPress={() => setExperiencePickerField('experienceMin')}
                activeOpacity={0.8}
              >
                <Text style={[styles.roleSelectorText, !form.experienceMin && styles.rolePlaceholder]}>
                  {getExperienceLabel(form.experienceMin)}
                </Text>
                <Text style={styles.roleSelectorArrow}>▼</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.flex}>
              <Text style={styles.subLabel}>Maximum (years)</Text>
              <TouchableOpacity
                style={styles.roleSelector}
                onPress={() => setExperiencePickerField('experienceMax')}
                activeOpacity={0.8}
              >
                <Text style={[styles.roleSelectorText, !form.experienceMax && styles.rolePlaceholder]}>
                  {getExperienceLabel(form.experienceMax)}
                </Text>
                <Text style={styles.roleSelectorArrow}>▼</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Location</Text>
          <FieldLabel text="City" required />
          <View style={styles.cityInputWrapper}>
            <TextInput
              style={[styles.input, styles.cityInput]}
              placeholder="Type or select a city"
              placeholderTextColor="#98A2B3"
              value={form.city}
              onFocus={() => setShowCityOptions(true)}
              onChangeText={value => {
                updateForm('city', value);
                updateForm('localities', []);
                setShowLocalityOptions(false);
                setShowCityOptions(true);
              }}
            />
            <TouchableOpacity
              style={styles.cityDropdownToggle}
              onPress={() => setShowCityOptions(visible => !visible)}
              accessibilityRole="button"
              accessibilityLabel={showCityOptions ? 'Hide city suggestions' : 'Show city suggestions'}
            >
              <Text style={styles.cityDropdownArrow}>▼</Text>
            </TouchableOpacity>
          </View>
          {showCityOptions && (
            <ScrollView
              style={styles.cityDropdown}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
            >
              {filteredCities.length ? filteredCities.map(city => (
                <TouchableOpacity
                  key={city}
                  style={styles.cityOption}
                  onPress={() => {
                    updateForm('city', city);
                    updateForm('localities', []);
                    setShowLocalityOptions(false);
                    setShowCityOptions(false);
                  }}
                >
                  <Text style={styles.cityOptionText}>{city}</Text>
                </TouchableOpacity>
              )) : (
                <Text style={styles.noCitiesFound}>No matching cities.</Text>
              )}
            </ScrollView>
          )}

          <FieldLabel text="Localities" required helper="Up to 5" />
          <TouchableOpacity
            style={[styles.roleSelector, form.localities.length >= 5 && styles.disabledButton]}
            onPress={() => setShowLocalityOptions(visible => !visible)}
            disabled={form.localities.length >= 5}
            activeOpacity={0.8}
          >
            <Text style={[styles.roleSelectorText, styles.rolePlaceholder]}>
              {form.localities.length >= 5 ? 'Maximum of 5 localities selected' : 'Select a locality'}
            </Text>
            <Text style={styles.roleSelectorArrow}>▼</Text>
          </TouchableOpacity>
          {showLocalityOptions && (
            <View style={styles.cityDropdown}>
              {LOCALITY_OPTIONS.filter(locality =>
                !form.localities.some(selected => selected.toLowerCase() === locality.toLowerCase()),
              ).map(locality => (
                <TouchableOpacity
                  key={locality}
                  style={styles.cityOption}
                  onPress={() => {
                    if (addLocality(locality)) setShowLocalityOptions(false);
                  }}
                >
                  <Text style={styles.cityOptionText}>{locality}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          <View style={styles.localityChips}>
            {form.localities.map(locality => (
              <View key={locality} style={styles.localityChip}>
                <Text style={styles.localityChipText}>{locality}</Text>
                <TouchableOpacity onPress={() => removeLocality(locality)} hitSlop={8}>
                  <Text style={styles.removeChip}>×</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>
          <Text style={styles.helperText}>{form.localities.length}/5 localities added</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Job Description</Text>
          <FieldLabel text="Description" required />
          <TextInput
            style={[styles.input, styles.descriptionInput]}
            placeholder="Type or paste the job description here. Only plain text is supported."
            placeholderTextColor="#98A2B3"
            multiline
            textAlignVertical="top"
            maxLength={3000}
            value={form.description}
            onChangeText={value => {
              if (MOBILE_NUMBER_PATTERN.test(value.replace(/[\s\-().]/g, ''))) {
                showAlert('Mobile number not allowed', 'Mobile numbers cannot be included in the job description.', 'warning');
                return;
              }
              updateForm('description', value);
            }}
          />
          <View style={styles.descriptionFooter}>
            <Text style={styles.helperText}>Mobile numbers are not allowed.</Text>
            <Text style={styles.counter}>{form.description.length}/3000</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recruiter Details</Text>
          <Text style={styles.sectionHint}>These details cannot be changed later.</Text>

          <FieldLabel text="Hiring for (Company name)" />
          <TextInput
            style={styles.input}
            placeholder="Company name (Max 50 characters)"
            placeholderTextColor="#98A2B3"
            maxLength={MAX_COMPANY_NAME_LENGTH}
            value={form.company}
            onChangeText={value =>
              updateForm('company', value.slice(0, MAX_COMPANY_NAME_LENGTH))
            }
          />

          <FieldLabel text="Phone" required />
          <View style={styles.phoneRow}>
            <View style={styles.countryCode}><Text style={styles.countryCodeText}>+91</Text></View>
            <TextInput
              style={[styles.input, styles.phoneInput]}
              placeholder="10-digit mobile"
              placeholderTextColor="#98A2B3"
              keyboardType="phone-pad"
              maxLength={10}
              value={form.contactPhone}
              onChangeText={value => {
                updateForm('contactPhone', cleanPhone(value));
                setOtpSent(false);
                setOtp('');
                setOtpVerifiedPhone('');
              }}
            />
            <TouchableOpacity
              style={[styles.otpButton, isPhoneVerified && styles.verifiedButton]}
              onPress={handleSendOTP}
              disabled={otpLoading || form.contactPhone.length !== 10 || isPhoneVerified}
            >
              {otpLoading && !otpSent ? <ActivityIndicator color="#fff" size="small" /> :
                <Text style={styles.otpButtonText}>{isPhoneVerified ? 'Verified' : 'Send OTP'}</Text>}
            </TouchableOpacity>
          </View>

          {otpSent && !isPhoneVerified && (
            <View style={[styles.phoneRow, styles.otpRow]}>
              <TextInput
                style={[styles.input, styles.phoneInput, styles.otpInput]}
                placeholder="Enter 6-digit OTP"
                placeholderTextColor="#98A2B3"
                keyboardType="number-pad"
                maxLength={6}
                value={otp}
                onChangeText={value => setOtp(value.replace(/\D/g, '').slice(0, 6))}
              />
              <TouchableOpacity
                style={[styles.otpButton, styles.confirmButton]}
                onPress={handleVerifyOTP}
                disabled={otpLoading || otp.length !== 6}
              >
                {otpLoading ? <ActivityIndicator color="#fff" size="small" /> :
                  <Text style={styles.otpButtonText}>Confirm</Text>}
              </TouchableOpacity>
            </View>
          )}

          <Text style={[styles.helperText, isPhoneVerified && styles.successText]}>
            {isPhoneVerified ? 'Phone number verified.' : 'Verify this number with OTP before posting.'}
          </Text>

          <ToggleRow
            label="Phone same as WhatsApp number"
            value={form.phoneSameAsWhatsapp}
            onValueChange={value => {
              updateForm('phoneSameAsWhatsapp', value);
              if (value) updateForm('whatsappNumber', form.contactPhone);
            }}
          />

          {!form.phoneSameAsWhatsapp && (
            <>
              <FieldLabel text="WhatsApp Number" />
              <TextInput
                style={styles.input}
                placeholder="10-digit WhatsApp number"
                placeholderTextColor="#98A2B3"
                keyboardType="phone-pad"
                maxLength={10}
                value={form.whatsappNumber}
                onChangeText={value => updateForm('whatsappNumber', cleanPhone(value))}
              />
            </>
          )}

          <FieldLabel text="Alternate Number" helper="Optional" />
          <TextInput
            style={styles.input}
            placeholder="10-digit alternate number"
            placeholderTextColor="#98A2B3"
            keyboardType="phone-pad"
            maxLength={10}
            value={form.alternateMobile}
            onChangeText={value => updateForm('alternateMobile', cleanPhone(value))}
          />

          <ToggleRow
            label="Display my contact details to candidate"
            value={form.showContact}
            onValueChange={value => updateForm('showContact', value)}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Remote Work</Text>
          <FieldLabel text="Can this job be done remotely?" required />
          <View style={styles.segmentRow}>
            {REMOTE_OPTIONS.map(option => {
              const selected = form.remoteWork === option;
              return (
                <TouchableOpacity
                  key={option}
                  style={[styles.segment, selected && styles.segmentSelected]}
                  onPress={() => updateForm('remoteWork', option)}
                >
                  <Text style={[styles.segmentText, selected && styles.segmentTextSelected]}>{option}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.section}>
          <View style={styles.termsRow}>
            <TouchableOpacity
              onPress={() => updateForm('termsAccepted', !form.termsAccepted)}
              activeOpacity={0.8}
            >
              <View style={[styles.checkbox, form.termsAccepted && styles.checkboxChecked]}>
                {form.termsAccepted ? <Text style={styles.checkmark}>✓</Text> : null}
              </View>
            </TouchableOpacity>
            <Text style={styles.termsText}>
              I agree to the{' '}
              <Text style={styles.termsEmphasis} onPress={() => setShowTerms(true)}>
                Terms & Conditions
              </Text>{' '}
              and confirm that the information provided is accurate.
            </Text>
          </View>
        </View>

        <View style={styles.formActions}>
          <TouchableOpacity style={styles.cancelButton} onPress={() => setShowForm(false)}>
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.submitButton, (submitting || !form.termsAccepted || !isPhoneVerified) && styles.submitDisabled]}
            onPress={handleSubmit}
            disabled={submitting || !form.termsAccepted || !isPhoneVerified}
          >
            {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitButtonText}>Post Job</Text>}
          </TouchableOpacity>
        </View>
        <View style={{ height: 36 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );

  const renderJobCard = ({ item }: { item: any }) => {
    const id = String(item.id || item._id);
    const status = String(item.status || 'UNKNOWN').toUpperCase();
    const meta = STATUS_META[status] || {
      label: status,
      color: '#475467',
      bg: '#f2f4f7',
      note: '',
    };
    const expanded = expandedJobId === id;
    const localities = Array.isArray(item.localities)
      ? item.localities.filter((value: string) => value && value.trim() && value.toLowerCase() !== 'null')
      : [];

    return (
      <View style={styles.jobCard}>
        <View style={styles.cardStatusRow}>
          <View style={[styles.statusBadge, { backgroundColor: meta.bg }]}>
            <View style={[styles.statusDot, { backgroundColor: meta.color }]} />
            <Text style={[styles.statusText, { color: meta.color }]}>{meta.label}</Text>
          </View>
          <Text style={styles.dateText}>{formatDate(item.createdAt)}</Text>
        </View>

        {!!meta.note && (
          <View style={[styles.statusNote, { backgroundColor: meta.bg }]}>
            <Text style={[styles.statusNoteText, { color: meta.color }]}>{meta.note}</Text>
          </View>
        )}

        <View style={styles.cardTitleRow}>
          <View style={styles.jobIcon}>
            <Ionicons name="briefcase-outline" size={22} color="#FFFFFF" />
          </View>
          <View style={styles.flex}>
            <Text style={styles.jobTitle}>{item.title || 'Untitled job'}</Text>
            {!!(item.company || item.city) && (
              <Text style={styles.jobSubtitle}>{[item.company, item.city].filter(Boolean).join(' · ')}</Text>
            )}
          </View>
        </View>

        <View style={styles.factsRow}>
          <View style={styles.factBox}>
            <Text style={styles.factLabel}>SALARY</Text>
            <Text style={styles.factValue}>{formatSalary(item)}{item.salaryMin != null || item.salaryMax != null ? '/mo' : ''}</Text>
          </View>
          <View style={styles.factBox}>
            <Text style={styles.factLabel}>EXPERIENCE</Text>
            <Text style={styles.factValue}>{formatExperience(item)}</Text>
          </View>
        </View>

        <View style={styles.badgeRow}>
          {!!item.role && <InfoBadge label={item.role} dark />}
          {!!item.category && item.category !== 'Other' && <InfoBadge label={item.category} />}
          {!!item.jobType && <InfoBadge label={item.jobType} />}
          {!!item.remoteWork && <InfoBadge label={`Remote: ${item.remoteWork}`} />}
        </View>

        {!!item.description && (
          <Text numberOfLines={expanded ? undefined : 2} style={styles.descriptionPreview}>
            {String(item.description).replace(/\*\*/g, '')}
          </Text>
        )}

        {expanded && (
          <View style={styles.expandedDetails}>
            {localities.length > 0 && (
              <View>
                <Text style={styles.detailHeading}>LOCALITIES</Text>
                <View style={styles.badgeRow}>
                  {localities.map((locality: string) => <InfoBadge key={locality} label={locality} />)}
                </View>
              </View>
            )}
            <View style={styles.contactPanel}>
              <Text style={styles.detailHeading}>CONTACT</Text>
              <DetailRow label="Phone" value={`+91 ${item.contactPhone || '-'}`} />
              <DetailRow label="WhatsApp" value={`+91 ${item.whatsappNumber || item.contactPhone || '-'}`} />
              {!!item.alternateMobile && <DetailRow label="Alternate" value={`+91 ${item.alternateMobile}`} />}
              {item.showContact === false && <Text style={styles.hiddenContact}>HIDDEN FROM CANDIDATES</Text>}
            </View>
          </View>
        )}

        <View style={styles.cardActions}>
          <TouchableOpacity
            style={styles.moreButton}
            onPress={() => setExpandedJobId(expanded ? null : id)}
          >
            <Text style={styles.moreButtonText}>{expanded ? 'Less details' : 'More details'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (showForm) return (
    <>
      {renderForm()}
      <Modal
        visible={showRolePicker}
        transparent
        animationType="fade"
        onRequestClose={closeRolePicker}
      >
        <View style={styles.rolePickerOverlay}>
          <View style={styles.rolePickerCard}>
            <View style={styles.rolePickerHeader}>
              <Text style={styles.rolePickerTitle}>Select Role</Text>
              <TouchableOpacity onPress={closeRolePicker} accessibilityRole="button">
                <Text style={styles.rolePickerClose}>×</Text>
              </TouchableOpacity>
            </View>
            <TextInput
              style={styles.roleSearchInput}
              placeholder="Search roles"
              placeholderTextColor="#98A2B3"
              value={roleSearch}
              onChangeText={setRoleSearch}
              autoCorrect={false}
            />
            <ScrollView
              style={styles.rolePickerList}
              keyboardShouldPersistTaps="handled"
            >
              {filteredRoleGroups.length ? filteredRoleGroups.map(group => (
                <View key={group.category}>
                  <Text style={styles.roleGroupTitle}>{group.category}</Text>
                  {group.roles.map(role => (
                    <TouchableOpacity
                      key={`${group.category}-${role}`}
                      style={[styles.roleOption, form.role === role && styles.roleOptionSelected]}
                      onPress={() => {
                        updateForm('category', group.category);
                        updateForm('role', role);
                        closeRolePicker();
                      }}
                    >
                      <Text style={[styles.roleOptionText, form.role === role && styles.roleOptionTextSelected]}>
                        {role}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )) : (
                <Text style={styles.noRoleResults}>No matching roles.</Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
      <Modal
        visible={experiencePickerField !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setExperiencePickerField(null)}
      >
        <View style={styles.rolePickerOverlay}>
          <View style={styles.rolePickerCard}>
            <View style={styles.rolePickerHeader}>
              <Text style={styles.rolePickerTitle}>
                Select {experiencePickerField === 'experienceMin' ? 'Min' : 'Max'} Experience
              </Text>
              <TouchableOpacity
                onPress={() => setExperiencePickerField(null)}
                accessibilityRole="button"
              >
                <Text style={styles.rolePickerClose}>×</Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              style={styles.rolePickerList}
              keyboardShouldPersistTaps="handled"
            >
              {EXPERIENCE_OPTIONS.map(option => {
                const selected = experiencePickerField !== null &&
                  form[experiencePickerField] === option.value;
                return (
                  <TouchableOpacity
                    key={option.value || 'empty'}
                    style={[styles.roleOption, selected && styles.roleOptionSelected]}
                    onPress={() => {
                      if (experiencePickerField === 'experienceMin') {
                        updateForm('experienceMin', option.value);
                      } else if (experiencePickerField === 'experienceMax') {
                        updateForm('experienceMax', option.value);
                      }
                      setExperiencePickerField(null);
                    }}
                  >
                    <Text style={[styles.roleOptionText, selected && styles.roleOptionTextSelected]}>
                      {option.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
      <TermsAndConditionsModal
        isOpen={showTerms}
        onClose={() => setShowTerms(false)}
      />
      <CustomAlert
        visible={alert.visible}
        title={alert.title}
        message={alert.message}
        type={alert.type}
        onConfirm={() => setAlert(current => ({ ...current, visible: false }))}
      />
    </>
  );

  return (
    <View style={styles.container}>
      <View style={styles.listHeader}>
        <View style={styles.flex}>
          <Text style={styles.listTitle}>Job Postings</Text>
          <Text style={styles.listSubtitle}>Post a job requirement to hire employees</Text>
        </View>
        <TouchableOpacity style={styles.refreshButton} onPress={() => fetchJobs()} disabled={loading}>
          {loading ? <ActivityIndicator size="small" color="#0B192C" /> : <Text style={styles.refreshText}>↻</Text>}
        </TouchableOpacity>
        <TouchableOpacity style={styles.postButton} onPress={() => setShowForm(true)}>
          <Text style={styles.postButtonText}>＋ Post Job</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{jobs.length}</Text>
          <Text style={styles.summaryLabel}>TOTAL JOBS</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={[styles.summaryValue, { color: '#15803d' }]}>{statusSummary.active}</Text>
          <Text style={styles.summaryLabel}>ACTIVE</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={[styles.summaryValue, { color: '#b45309' }]}>{statusSummary.pending}</Text>
          <Text style={styles.summaryLabel}>PENDING</Text>
        </View>
      </View>

      {loading && jobs.length === 0 ? (
        <ActivityIndicator style={{ marginTop: 40 }} size="large" color="#0B192C" />
      ) : (
        <FlatList
          data={jobs}
          keyExtractor={(item, index) => String(item.id || item._id || index)}
          renderItem={renderJobCard}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          contentContainerStyle={jobs.length === 0 ? styles.emptyContainer : styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="briefcase-outline" size={48} color="#94A3B8" style={styles.emptyIcon} />
              <Text style={styles.emptyTitle}>No job postings yet</Text>
              <Text style={styles.emptySubtitle}>Tap "Post Job" to post your first requirement.</Text>
            </View>
          }
        />
      )}

      <CustomAlert
        visible={alert.visible}
        title={alert.title}
        message={alert.message}
        type={alert.type}
        onConfirm={() => setAlert(current => ({ ...current, visible: false }))}
      />
    </View>
  );
};

const FieldLabel = ({
  text,
  required,
  helper,
}: {
  text: string;
  required?: boolean;
  helper?: string;
}) => (
  <View style={styles.fieldLabelRow}>
    <Text style={styles.label}>{text}{required ? <Text style={styles.required}> *</Text> : null}</Text>
    {!!helper && <Text style={styles.labelHelper}>({helper})</Text>}
  </View>
);

const ToggleRow = ({
  label,
  value,
  onValueChange,
}: {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) => (
  <View style={styles.toggleRow}>
    <Text style={styles.toggleLabel}>{label}</Text>
    <Switch
      value={value}
      onValueChange={onValueChange}
      trackColor={{ false: '#D0D5DD', true: '#A7C5F5' }}
      thumbColor={value ? '#1D4ED8' : '#F9FAFB'}
    />
  </View>
);

const InfoBadge = ({ label, dark }: { label: string; dark?: boolean }) => (
  <View style={[styles.infoBadge, dark && styles.infoBadgeDark]}>
    <Text style={[styles.infoBadgeText, dark && styles.infoBadgeTextDark]}>{label}</Text>
  </View>
);

const DetailRow = ({ label, value }: { label: string; value: string }) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}</Text>
    <Text style={styles.detailValue}>{value}</Text>
  </View>
);

export default HiringScreen;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: '#F8FAFC' },

  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  listTitle: { color: '#0F172A', fontSize: 19, fontWeight: '900' },
  listSubtitle: { color: '#64748B', fontSize: 11, marginTop: 3 },
  refreshButton: {
    width: 36, height: 36, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0',
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF',
  },
  refreshText: { color: '#0B192C', fontSize: 24, lineHeight: 28, fontWeight: '700' },
  postButton: { backgroundColor: '#0B192C', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11 },
  postButtonText: { color: '#FFFFFF', fontWeight: '800', fontSize: 12 },

  summaryRow: { flexDirection: 'row', gap: 9, paddingHorizontal: 16, paddingTop: 13, paddingBottom: 4 },
  summaryCard: {
    flex: 1, backgroundColor: '#FFFFFF', borderRadius: 12, padding: 11,
    borderWidth: 1, borderColor: '#E8EDF3',
  },
  summaryValue: { fontSize: 20, fontWeight: '900', color: '#0F172A' },
  summaryLabel: { fontSize: 9, color: '#98A2B3', fontWeight: '800', marginTop: 3, letterSpacing: 0.4 },

  listContent: { padding: 16, paddingTop: 12, paddingBottom: 28 },
  emptyContainer: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyState: { alignItems: 'center', paddingHorizontal: 24 },
  emptyIcon: { marginBottom: 12 },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: '#334155' },
  emptySubtitle: { fontSize: 12, color: '#94A3B8', marginTop: 6, textAlign: 'center' },

  jobCard: {
    backgroundColor: '#FFFFFF', borderRadius: 16, marginBottom: 13, paddingBottom: 12,
    borderWidth: 1, borderColor: '#E2E8F0', overflow: 'hidden',
  },
  cardStatusRow: {
    minHeight: 38, paddingHorizontal: 13, borderBottomWidth: 1, borderBottomColor: '#F1F5F9',
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 9, paddingVertical: 5, borderRadius: 20 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 9, fontWeight: '900' },
  dateText: { color: '#98A2B3', fontSize: 10, fontWeight: '600' },
  statusNote: { marginHorizontal: 13, marginTop: 10, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 8 },
  statusNoteText: { fontSize: 10, fontWeight: '700' },
  cardTitleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, paddingHorizontal: 13, paddingTop: 13 },
  jobIcon: { width: 42, height: 42, borderRadius: 11, backgroundColor: '#0B192C', alignItems: 'center', justifyContent: 'center' },
  jobTitle: { color: '#111827', fontSize: 14, fontWeight: '800', lineHeight: 19 },
  jobSubtitle: { color: '#64748B', fontSize: 11, marginTop: 3 },
  factsRow: { flexDirection: 'row', marginHorizontal: 13, marginTop: 12, borderRadius: 10, overflow: 'hidden', borderWidth: 1, borderColor: '#F1F5F9' },
  factBox: { flex: 1, backgroundColor: '#FFFFFF', paddingHorizontal: 10, paddingVertical: 9 },
  factLabel: { color: '#98A2B3', fontSize: 9, fontWeight: '900', letterSpacing: 0.5 },
  factValue: { color: '#111827', fontSize: 12, fontWeight: '800', marginTop: 4 },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, paddingHorizontal: 13, paddingTop: 11 },
  infoBadge: { backgroundColor: '#F1F5F9', paddingHorizontal: 8, paddingVertical: 5, borderRadius: 6 },
  infoBadgeDark: { backgroundColor: '#0F172A' },
  infoBadgeText: { color: '#475569', fontSize: 9, fontWeight: '800' },
  infoBadgeTextDark: { color: '#FFFFFF' },
  descriptionPreview: { color: '#64748B', fontSize: 11, lineHeight: 17, marginHorizontal: 13, marginTop: 11 },
  expandedDetails: { paddingHorizontal: 13, paddingTop: 13, gap: 12 },
  detailHeading: { color: '#98A2B3', fontSize: 9, fontWeight: '900', letterSpacing: 0.6, marginBottom: 7 },
  contactPanel: { backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 11, padding: 11 },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, paddingVertical: 3 },
  detailLabel: { color: '#64748B', fontSize: 10, fontWeight: '700' },
  detailValue: { color: '#111827', fontSize: 10, fontWeight: '700' },
  hiddenContact: { color: '#98A2B3', fontSize: 9, fontWeight: '900', marginTop: 8 },
  cardActions: { flexDirection: 'row', gap: 9, paddingHorizontal: 13, paddingTop: 13 },
  moreButton: { flex: 1, borderWidth: 1, borderColor: '#CBD5E1', borderRadius: 9, paddingVertical: 9, alignItems: 'center' },
  moreButtonText: { color: '#334155', fontSize: 11, fontWeight: '800' },

  formScroll: { flex: 1 },
  formContent: { paddingBottom: 10 },
  formTopBar: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, backgroundColor: '#0B192C' },
  backButton: { paddingVertical: 8, paddingRight: 4 },
  backButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  formTopTitles: { flex: 1 },
  eyebrow: { color: '#94A3B8', fontSize: 9, fontWeight: '900', letterSpacing: 1 },
  formPageTitle: { color: '#FFFFFF', fontSize: 17, fontWeight: '900', marginTop: 2 },
  section: { backgroundColor: '#FFFFFF', marginTop: 10, padding: 15 },
  sectionTitle: { color: '#1F2937', fontSize: 13, fontWeight: '900', letterSpacing: 0.6, marginBottom: 5, textTransform: 'uppercase' },
  sectionHint: { color: '#98A2B3', fontSize: 10, marginBottom: 5 },
  fieldLabelRow: { flexDirection: 'row', alignItems: 'center', marginTop: 12, marginBottom: 6 },
  label: { color: '#475467', fontSize: 11, fontWeight: '800' },
  required: { color: '#DC2626' },
  labelHelper: { color: '#98A2B3', fontSize: 10, marginLeft: 5 },
  input: {
    backgroundColor: '#F1F3F6', borderRadius: 9, paddingHorizontal: 12, paddingVertical: 11,
    color: '#111827', fontSize: 13, borderWidth: 1, borderColor: '#F1F3F6',
  },
  cityInputWrapper: { position: 'relative' },
  cityInput: { paddingRight: 38 },
  cityDropdownToggle: { position: 'absolute', right: 12, top: 0, bottom: 0, justifyContent: 'center' },
  cityDropdownArrow: { color: '#98A2B3', fontSize: 11 },
  cityDropdown: { maxHeight: 224, marginTop: 4, borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0', backgroundColor: '#FFFFFF' },
  cityOption: { paddingHorizontal: 12, paddingVertical: 9, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  cityOptionText: { color: '#475467', fontSize: 12, fontWeight: '600' },
  noCitiesFound: { color: '#64748B', fontSize: 12, textAlign: 'center', padding: 18 },
  roleSelector: {
    backgroundColor: '#F1F3F6', borderRadius: 9, paddingHorizontal: 12, paddingVertical: 13,
    borderWidth: 1, borderColor: '#F1F3F6', flexDirection: 'row', alignItems: 'center',
  },
  roleSelectorText: { color: '#111827', fontSize: 13, flex: 1 },
  rolePlaceholder: { color: '#98A2B3' },
  roleSelectorArrow: { color: '#64748B', fontSize: 11, marginLeft: 8 },
  rolePickerOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  rolePickerCard: { backgroundColor: '#FFFFFF', borderRadius: 14, maxHeight: '85%', overflow: 'hidden' },
  rolePickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  rolePickerTitle: { color: '#111827', fontSize: 16, fontWeight: '900' },
  rolePickerClose: { color: '#64748B', fontSize: 27, lineHeight: 28 },
  roleSearchInput: { backgroundColor: '#F1F3F6', borderRadius: 9, margin: 12, paddingHorizontal: 12, paddingVertical: 10, color: '#111827', fontSize: 13 },
  rolePickerList: { flexGrow: 0, maxHeight: 450 },
  roleGroupTitle: { color: '#64748B', backgroundColor: '#F8FAFC', paddingHorizontal: 14, paddingVertical: 8, fontSize: 10, fontWeight: '900', textTransform: 'uppercase' },
  roleOption: { paddingHorizontal: 14, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  roleOptionSelected: { backgroundColor: '#EFF6FF' },
  roleOptionText: { color: '#475467', fontSize: 13, fontWeight: '600' },
  roleOptionTextSelected: { color: '#1D4ED8', fontWeight: '900' },
  noRoleResults: { color: '#64748B', fontSize: 12, textAlign: 'center', padding: 24 },
  counter: { color: '#98A2B3', fontSize: 9, textAlign: 'right', marginTop: 3 },
  optionList: { gap: 7 },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 9, paddingHorizontal: 11, paddingVertical: 10, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 9 },
  optionRowSelected: { borderColor: '#0B192C', backgroundColor: '#F8FAFC' },
  radioOuter: { width: 17, height: 17, borderRadius: 9, borderWidth: 1.5, borderColor: '#98A2B3', alignItems: 'center', justifyContent: 'center' },
  radioOuterSelected: { borderColor: '#0B192C' },
  radioInner: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#0B192C' },
  optionText: { color: '#475467', fontSize: 12, fontWeight: '600' },
  optionTextSelected: { color: '#111827', fontWeight: '900' },
  twoColumns: { flexDirection: 'row', gap: 10 },
  subLabel: { color: '#98A2B3', fontSize: 10, marginBottom: 5 },
  disabledButton: { opacity: 0.4 },
  localityChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 9 },
  localityChip: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: '#E2E8F0', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 18 },
  localityChipText: { color: '#334155', fontSize: 10, fontWeight: '800' },
  removeChip: { color: '#64748B', fontSize: 16, fontWeight: '900' },
  helperText: { color: '#98A2B3', fontSize: 9, marginTop: 5 },
  descriptionInput: { minHeight: 115, paddingTop: 12, textAlignVertical: 'top' },
  descriptionFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  phoneRow: { flexDirection: 'row', alignItems: 'stretch', gap: 7 },
  countryCode: { paddingHorizontal: 10, backgroundColor: '#E9EDF2', borderRadius: 9, justifyContent: 'center' },
  countryCodeText: { color: '#475467', fontSize: 12, fontWeight: '900' },
  phoneInput: { flex: 1, minWidth: 0 },
  otpButton: { minWidth: 86, paddingHorizontal: 10, backgroundColor: '#0B192C', borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  otpButtonText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  verifiedButton: { backgroundColor: '#15803D' },
  otpRow: { marginTop: 9 },
  otpInput: { textAlign: 'center', letterSpacing: 3 },
  confirmButton: { backgroundColor: '#16A34A' },
  successText: { color: '#15803D', fontWeight: '800' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginTop: 14 },
  toggleLabel: { color: '#475467', fontSize: 11, fontWeight: '700', flex: 1 },
  segmentRow: { flexDirection: 'row', gap: 8 },
  segment: { flex: 1, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 9, alignItems: 'center', paddingVertical: 10 },
  segmentSelected: { backgroundColor: '#0B192C', borderColor: '#0B192C' },
  segmentText: { color: '#64748B', fontSize: 12, fontWeight: '800' },
  segmentTextSelected: { color: '#FFFFFF' },
  termsRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  checkbox: { width: 19, height: 19, borderWidth: 1.5, borderColor: '#94A3B8', borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  checkboxChecked: { backgroundColor: '#0B192C', borderColor: '#0B192C' },
  checkmark: { color: '#FFFFFF', fontSize: 12, fontWeight: '900' },
  termsText: { color: '#475467', fontSize: 11, lineHeight: 17, flex: 1 },
  termsEmphasis: { color: '#111827', fontWeight: '900', textDecorationLine: 'underline' },
  formActions: { flexDirection: 'row', gap: 9, paddingHorizontal: 15, paddingTop: 14 },
  cancelButton: { paddingHorizontal: 18, paddingVertical: 14, borderRadius: 10, backgroundColor: '#E9EDF2' },
  cancelButtonText: { color: '#475467', fontWeight: '800', fontSize: 12 },
  submitButton: { flex: 1, backgroundColor: '#1D4ED8', paddingVertical: 14, borderRadius: 10, alignItems: 'center' },
  submitDisabled: { opacity: 0.45 },
  submitButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '900' },
});
