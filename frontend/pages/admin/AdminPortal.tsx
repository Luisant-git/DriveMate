import React, { useState, useEffect, useMemo } from 'react';
import { API_BASE_URL } from '../../api/config.js';
import BookingWorkflow from './BookingWorkflow';
import PendingDriverApproval from './PendingDriverApproval';
import Customer from './Customer';
import Driver from './Driver';
import Lead from './Lead';
import LeadPackage from './LeadPackage';
import LeadSubscriptionList from './LeadSubscriptionList';
import SubscriptionList from './SubscriptionList';
import PricingManagement from '../../components/admin/PricingManagement';
import ServiceAreaManagement from '../../components/admin/ServiceAreaManagement';
import Reports from './Reports';
import OverdueReport from './OverdueReport';
import BookingRoutingConfig from './BookingRoutingConfig';
import AdminDeletedAccounts from './AdminDeletedAccounts';
import AdminJobRequirements from './AdminJobRequirements';
import PaymentLogs from './PaymentLogs';
import AdminPlatformCharges from './AdminPlatformCharges';
import AdminTopBanner from './AdminTopBanner';
import { createSubscriptionPlan, deleteSubscriptionPlan, getSubscriptionPlans, updateSubscriptionPlan, getSubscriptionCategories } from '@/api/subscription.js';
import { FaClipboardList, FaCheckCircle, FaCar, FaUsers, FaBullseye, FaBox, FaFileAlt, FaMoneyBillWave, FaMapMarkerAlt, FaCreditCard, FaChartBar, FaChartArea, FaTrashAlt, FaEdit, FaArrowUp, FaArrowDown } from 'react-icons/fa';
import { BiAnalyse, BiError } from 'react-icons/bi';
import ConfirmModal from '../../components/common/ConfirmModal';


type SubscriptionType = 'LOCAL' | 'OUTSTATION' | 'BOTH';

interface SubscriptionPlan {
  id: string;
  category?: string;
  name: string;
  duration: number;
  maxDuties?: number;
  price: number;
  description?: string;
  type?: SubscriptionType;
  isActive?: boolean;
  excessAmountPerRide?: number;
  minHours?: number;
  baseFare?: number;
  extraPerHourRate?: number;
}

interface PackageFormState {
  category: string;
  name: string;
  type: SubscriptionType;
  price: number;
  durationDays: number;
  maxDuties: number;
  minHours: number;
  baseFare: number;
  extraPerHourRate: number;
  description: string;
}

interface AdminPortalProps {
  onLogout?: () => void;
}

const AdminPortal: React.FC<AdminPortalProps> = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState<
    'DRIVERS' | 'CUSTOMERS' | 'LEADS' | 'LEAD_PACKAGES' | 'LEAD_SUBSCRIPTIONS' | 'PACKAGES' | 'PAYMENTS' | 'BOOKINGS' | 'APPROVALS' | 'SUBSCRIPTIONS' | 'PRICING' | 'SERVICE_AREAS' | 'REPORTS' | 'ROUTING_CONFIG' | 'OVERDUE_REPORT' | 'DELETED_ACCOUNTS' | 'JOBS' | 'PAYMENT_LOGS' | 'PLATFORM_CHARGES' | 'TOP_BANNER'
  >('BOOKINGS');
  const [currentPage, setCurrentPage] = useState(1);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const ITEMS_PER_PAGE = 10;

  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string | React.ReactNode;
    type: 'danger' | 'success' | 'info';
    confirmText?: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    type: 'info',
    onConfirm: () => { }
  });

  const closeConfirm = () => setConfirmConfig(prev => ({ ...prev, isOpen: false }));

  const [drivers, setDrivers] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);

  // Subscription packages (dynamic)
  const [packages, setPackages] = useState<SubscriptionPlan[]>([]);
  const [packagesLoading, setPackagesLoading] = useState(false);
  const [packageCategoryFilter, setPackageCategoryFilter] = useState<string>('All');

  const resolvePlanCategory = (plan: Partial<SubscriptionPlan> | any): string => {
    const currentCat = (plan?.category || '').trim();
    if (currentCat.toLowerCase() === 'uncategorized') {
      return 'Uncategorized';
    }
    if (currentCat && !['general', 'all'].includes(currentCat.toLowerCase())) {
      return currentCat;
    }
    const name = (plan?.name || '').toLowerCase();
    const desc = (plan?.description || '').toLowerCase();
    const combined = `${name} ${desc}`;

    if (
      combined.includes('diamond') ||
      combined.includes('new - 72') ||
      combined.includes('new - 84') ||
      combined.includes('new - 96') ||
      combined.includes('new - 9') ||
      combined.includes('new - 11') ||
      combined.includes('new - 23')
    ) {
      return 'Diamond';
    }
    if (
      combined.includes('platinum') ||
      combined.includes('old - 36') ||
      combined.includes('old - 52') ||
      combined.includes('old - 63') ||
      combined.includes('old - 5') ||
      combined.includes('old - 7') ||
      combined.includes('old - 17') ||
      combined.includes('old - 18')
    ) {
      return 'Platinum';
    }
    if (combined.includes('gold')) {
      return 'Gold';
    }
    if (combined.includes('silver plus')) {
      return 'Silver Plus';
    }
    if (combined.includes('silver') || combined.includes('spare driver')) {
      return 'Silver';
    }
    if (combined.includes('monthly') || plan?.type === 'MONTHLY') {
      return 'Monthly';
    }
    return 'Silver';
  };

  // Category Master state (no hardcoded defaults — admins can add/remove any category)
  const DEFAULT_PACKAGE_CATEGORIES: string[] = [];
  const [customCategories, setCustomCategories] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('admin_subscription_categories');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [showCategoryMaster, setShowCategoryMaster] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [categoryMasterError, setCategoryMasterError] = useState('');
  const [categoryMasterSuccess, setCategoryMasterSuccess] = useState('');
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editingCategoryInput, setEditingCategoryInput] = useState('');
  const [isCategoryMutating, setIsCategoryMutating] = useState(false);
  const [categoryOrderDrafts, setCategoryOrderDrafts] = useState<Record<string, string>>({});
  const [isOrderDirty, setIsOrderDirty] = useState(false);

  // Combined unique list of categories ordered by server/saved Category Master order
  const allCategories = useMemo(() => {
    const pkgCats = packages.map((p) => resolvePlanCategory(p)).filter(Boolean) as string[];
    const seen = new Set<string>();
    const result: string[] = [];
    for (const raw of [...DEFAULT_PACKAGE_CATEGORIES, ...customCategories, ...pkgCats]) {
      const clean = (raw || '').trim();
      const lower = clean.toLowerCase();
      if (!clean || ['general', 'all', 'uncategorized'].includes(lower) || seen.has(lower)) continue;
      seen.add(lower);
      result.push(clean);
    }
    return result;
  }, [packages, customCategories]);

  useEffect(() => {
    if (!isOrderDirty) {
      const next: Record<string, string> = {};
      allCategories.forEach((cat, idx) => {
        next[cat] = String(idx + 1);
      });
      setCategoryOrderDrafts(next);
    }
  }, [allCategories, isOrderDirty]);

  const hasUncategorizedPackages = useMemo(
    () => packages.some((p) => resolvePlanCategory(p).toLowerCase() === 'uncategorized'),
    [packages],
  );

  const persistCustomCategories = (cats: string[]) => {
    setCustomCategories(cats);
    try {
      localStorage.setItem('admin_subscription_categories', JSON.stringify(cats));
    } catch (err) {
      console.error('Failed to save categories to localStorage:', err);
    }
  };

  const persistCategoryOrder = async (orderedNames: string[]) => {
    setIsCategoryMutating(true);
    setCategoryMasterError('');
    setCategoryMasterSuccess('');
    try {
      const res = await reorderSubscriptionCategories(orderedNames);
      if (!res.success) {
        setCategoryMasterError(res.message || 'Failed to save category order');
        return;
      }
      const savedOrder: string[] = Array.isArray(res.data?.categories)
        ? res.data.categories
        : orderedNames;
      persistCustomCategories(savedOrder);
      const nextDrafts: Record<string, string> = {};
      savedOrder.forEach((cat, idx) => {
        nextDrafts[cat] = String(idx + 1);
      });
      setCategoryOrderDrafts(nextDrafts);
      setIsOrderDirty(false);
      setCategoryMasterSuccess('Category order saved! Applied to Admin & Driver portals.');
      await fetchPackages();
    } catch (err) {
      console.error('Failed to reorder categories:', err);
      setCategoryMasterError('Failed to save category order');
    } finally {
      setIsCategoryMutating(false);
    }
  };

  const handleMoveCategory = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= allCategories.length) return;
    const reordered = [...allCategories];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    await persistCategoryOrder(reordered);
  };

  const handleOrderDraftChange = (cat: string, value: string) => {
    setCategoryOrderDrafts((prev) => ({ ...prev, [cat]: value }));
    setIsOrderDirty(true);
    if (categoryMasterSuccess) setCategoryMasterSuccess('');
    if (categoryMasterError) setCategoryMasterError('');
  };

  const handleSaveCategoryOrder = async () => {
    const sorted = allCategories
      .map((cat, idx) => {
        const raw = categoryOrderDrafts[cat];
        const parsed = raw !== undefined && raw.trim() !== '' ? Number(raw) : idx + 1;
        return {
          cat,
          order: Number.isFinite(parsed) && parsed > 0 ? parsed : idx + 1,
          idx,
        };
      })
      .sort((a, b) => (a.order !== b.order ? a.order - b.order : a.idx - b.idx))
      .map((item) => item.cat);

    await persistCategoryOrder(sorted);
  };

  const handleResetCategoryOrderDrafts = () => {
    const reset: Record<string, string> = {};
    allCategories.forEach((cat, idx) => {
      reset[cat] = String(idx + 1);
    });
    setCategoryOrderDrafts(reset);
    setIsOrderDirty(false);
    setCategoryMasterError('');
  };

  const handleAddCategory = async (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) {
      setCategoryMasterError('Category name cannot be empty');
      return;
    }
    if (['all', 'general', 'uncategorized'].includes(trimmed.toLowerCase())) {
      setCategoryMasterError(`"${trimmed}" is a reserved category name`);
      return;
    }
    if (allCategories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
      setCategoryMasterError(`Category "${trimmed}" already exists`);
      return;
    }

    setIsCategoryMutating(true);
    setCategoryMasterError('');
    setCategoryMasterSuccess('');
    try {
      const res = await createSubscriptionCategory(trimmed, allCategories.length + 1);
      if (!res.success) {
        setCategoryMasterError(res.message || 'Failed to add category');
        return;
      }
      const updated = Array.from(new Set([...allCategories, trimmed]));
      persistCustomCategories(updated);
      setPackageForm((prev) => ({
        ...prev,
        category: trimmed,
      }));
      setNewCategoryInput('');
      setCategoryMasterSuccess(`Category "${trimmed}" added.`);
      await fetchPackages();
    } catch (err) {
      console.error('Failed to add category:', err);
      setCategoryMasterError('Failed to add category');
    } finally {
      setIsCategoryMutating(false);
    }
  };

  const handleRenameCategory = async (oldName: string, newName: string) => {
    const trimmedNew = newName.trim();
    if (!trimmedNew) {
      setCategoryMasterError('Category name cannot be empty');
      return;
    }
    if (['all', 'general', 'uncategorized'].includes(trimmedNew.toLowerCase())) {
      setCategoryMasterError(`"${trimmedNew}" is a reserved category name`);
      return;
    }
    if (trimmedNew === oldName) {
      setEditingCategory(null);
      setEditingCategoryInput('');
      setCategoryMasterError('');
      return;
    }
    const duplicateOther = allCategories.some(
      (c) => c.toLowerCase() !== oldName.toLowerCase() && c.toLowerCase() === trimmedNew.toLowerCase(),
    );
    if (duplicateOther) {
      setCategoryMasterError(`Category "${trimmedNew}" already exists`);
      return;
    }

    setIsCategoryMutating(true);
    setCategoryMasterError('');
    try {
      const res = await renameSubscriptionCategory(oldName, trimmedNew);
      if (!res.success) {
        setCategoryMasterError(res.message || 'Failed to rename category');
        return;
      }

      const updatedCustom = customCategories.some((c) => c.toLowerCase() === oldName.toLowerCase())
        ? customCategories.map((c) => (c.toLowerCase() === oldName.toLowerCase() ? trimmedNew : c))
        : [...customCategories, trimmedNew];
      persistCustomCategories(Array.from(new Set(updatedCustom)));

      setPackages((prev) =>
        prev.map((p) =>
          resolvePlanCategory(p).toLowerCase() === oldName.toLowerCase()
            ? { ...p, category: trimmedNew }
            : p,
        ),
      );

      if (packageCategoryFilter.toLowerCase() === oldName.toLowerCase()) {
        setPackageCategoryFilter(trimmedNew);
      }
      if (packageForm.category.toLowerCase() === oldName.toLowerCase()) {
        setPackageForm((prev) => ({ ...prev, category: trimmedNew }));
      }
      setEditingCategory(null);
      setEditingCategoryInput('');
      await fetchPackages();
    } catch (err) {
      console.error('Failed to rename category:', err);
      setCategoryMasterError('Failed to rename category');
    } finally {
      setIsCategoryMutating(false);
    }
  };

  const executeDeleteCategory = async (catToDelete: string) => {
    setIsCategoryMutating(true);
    setCategoryMasterError('');
    try {
      const res = await deleteSubscriptionCategory(catToDelete, 'Uncategorized');
      if (!res.success) {
        setCategoryMasterError(res.message || 'Failed to delete category');
        return;
      }

      const updatedCustom = customCategories.filter(
        (c) => c.toLowerCase() !== catToDelete.toLowerCase(),
      );
      persistCustomCategories(updatedCustom);

      setPackages((prev) =>
        prev.map((p) =>
          resolvePlanCategory(p).toLowerCase() === catToDelete.toLowerCase()
            ? { ...p, category: 'Uncategorized' }
            : p,
        ),
      );

      if (packageCategoryFilter.toLowerCase() === catToDelete.toLowerCase()) {
        setPackageCategoryFilter('All');
      }
      if (packageForm.category.toLowerCase() === catToDelete.toLowerCase()) {
        const nextRemaining = allCategories.filter(
          (c) => c.toLowerCase() !== catToDelete.toLowerCase(),
        );
        setPackageForm((prev) => ({ ...prev, category: nextRemaining[0] || '' }));
      }
      if (editingCategory?.toLowerCase() === catToDelete.toLowerCase()) {
        setEditingCategory(null);
        setEditingCategoryInput('');
      }
      await fetchPackages();
    } catch (err) {
      console.error('Failed to delete category:', err);
      setCategoryMasterError('Failed to delete category');
    } finally {
      setIsCategoryMutating(false);
    }
  };

  const handleDeleteCategory = (catToDelete: string) => {
    const inUseCount = packages.filter(
      (p) => resolvePlanCategory(p).toLowerCase() === catToDelete.toLowerCase(),
    ).length;

    setConfirmConfig({
      isOpen: true,
      title: 'Delete Category',
      type: 'danger',
      confirmText: 'Delete Category',
      message: (
        <div>
          <p>
            Are you sure you want to delete category{' '}
            <strong className="text-gray-900">{catToDelete}</strong>?
          </p>
          {inUseCount > 0 && (
            <p className="text-xs text-gray-500 mt-1.5">
              {inUseCount} assigned package(s) will be moved to &ldquo;Uncategorized&rdquo;.
            </p>
          )}
        </div>
      ),
      onConfirm: async () => {
        closeConfirm();
        await executeDeleteCategory(catToDelete);
      },
    });
  };

  // Modal and form state for Add/Edit package
  const [isPackageModalOpen, setIsPackageModalOpen] = useState(false);
  const [editingPackage, setEditingPackage] = useState<SubscriptionPlan | null>(null);
  const [packageForm, setPackageForm] = useState<PackageFormState>({
    category: 'Silver',
    name: '',
    type: 'LOCAL',
    price: 0,
    durationDays: 0,
    maxDuties: 0,
    minHours: 0,
    baseFare: 0,
    extraPerHourRate: 0,
    description: '',
  });
  const [isSavingPackage, setIsSavingPackage] = useState(false);
  const [packageModalError, setPackageModalError] = useState<string | null>(null);

  useEffect(() => {
    if (activeTab === 'DRIVERS') {
      fetchDrivers();
    } else if (activeTab === 'PACKAGES') {
      fetchPackages();
    }
  }, [activeTab]);

  const fetchDrivers = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/drivers`, {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        setDrivers(Array.isArray(data) ? data : []);
      } else {
        console.error('Failed to fetch drivers:', response.status);
        setDrivers([]);
      }
    } catch (error) {
      console.error('Error fetching drivers:', error);
      setDrivers([]);
    }
  };

  const fetchPackages = async () => {
    try {
      setPackagesLoading(true);
      const [res, catsRes] = await Promise.all([
        getSubscriptionPlans(),
        getSubscriptionCategories(),
      ]);

      console.log('getSubscriptionPlans response:', res);

      if (!res.success) {
        console.error('Failed to fetch packages:', res.message || res.error);
        setPackages([]);
      } else if (Array.isArray(res.data)) {
        const normalized = (res.data as SubscriptionPlan[]).map((p) => ({
          ...p,
          category: resolvePlanCategory(p),
        }));
        setPackages(normalized);
      } else if (res.data && typeof res.data === 'object') {
        const p = res.data as SubscriptionPlan;
        setPackages([{ ...p, category: resolvePlanCategory(p) }]);
      } else {
        setPackages([]);
      }

      if (catsRes && catsRes.success && Array.isArray(catsRes.data)) {
        setCustomCategories((prev) => {
          const serverCats = catsRes.data as string[];
          const seen = new Set<string>();
          const merged: string[] = [];
          for (const raw of [...serverCats, ...prev]) {
            const clean = (raw || '').trim();
            const lower = clean.toLowerCase();
            if (!clean || ['general', 'all', 'uncategorized'].includes(lower) || seen.has(lower)) continue;
            seen.add(lower);
            merged.push(clean);
          }
          try {
            localStorage.setItem('admin_subscription_categories', JSON.stringify(merged));
          } catch { }
          return merged;
        });
      }
    } catch (error) {
      console.error('Error fetching packages:', error);
      setPackages([]);
    } finally {
      setPackagesLoading(false);
    }
  };

  const handleTabChange = (tab: typeof activeTab) => {
    setActiveTab(tab);
    setCurrentPage(1);
    setSidebarOpen(false);
  };

  // Pagination Helper
  const getPaginatedData = <T,>(data: T[]) => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return {
      data: data.slice(startIndex, endIndex),
      total: data.length,
      totalPages: Math.ceil(data.length / ITEMS_PER_PAGE),
    };
  };

  const driverData = getPaginatedData(drivers);
  const paymentData = getPaginatedData(payments);

  const PaginationControls = ({
    total,
    totalPages,
  }: {
    total: number;
    totalPages: number;
  }) => {
    if (total === 0) return null;

    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = Math.min(startIndex + ITEMS_PER_PAGE, total);

    return (
      <div className="flex flex-col md:flex-row justify-between items-center p-4 border-t border-gray-100 gap-4 bg-white">
        <span className="text-xs text-gray-500 font-medium">
          Showing {startIndex + 1}-{endIndex} of {total} entries
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            className="px-3 py-1 rounded border border-gray-200 text-xs font-bold disabled:opacity-50 disabled:bg-gray-50 hover:bg-gray-50 transition text-gray-700"
          >
            Previous
          </button>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              onClick={() => setCurrentPage(page)}
              className={`w-8 h-8 rounded text-xs font-bold flex items-center justify-center transition ${currentPage === page
                ? 'bg-[#0B192C] text-white'
                : 'hover:bg-gray-50 text-gray-600'
                }`}
            >
              {page}
            </button>
          ))}
          <button
            onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            className="px-3 py-1 rounded border border-gray-200 text-xs font-bold disabled:opacity-50 disabled:bg-gray-50 hover:bg-gray-50 transition text-gray-700"
          >
            Next
          </button>
        </div>
      </div>
    );
  };

  // --------------- PACKAGE MODAL HANDLERS ---------------

  // The excess amount is never entered here — it is worked out per ride from the
  // package, so the form only carries Min Hours and Extra/Hr Rate.
  const openAddPackageModal = () => {
    setEditingPackage(null);
    setPackageForm({
      category: 'Silver',
      name: '',
      type: 'LOCAL',
      price: 0,
      durationDays: 0,
      maxDuties: 0,
      minHours: 0,
      baseFare: 0,
      extraPerHourRate: 0,
      description: '',
    });
    setPackageModalError(null);
    setIsPackageModalOpen(true);
  };

  const openEditPackageModal = (pkg: SubscriptionPlan) => {
    const resolvedCat = resolvePlanCategory(pkg);
    const planType: SubscriptionType = (pkg.type as SubscriptionType) || 'LOCAL';

    setEditingPackage(pkg);
    setPackageForm({
      category: resolvedCat,
      name: pkg.name || '',
      type: planType,
      price: pkg.price || 0,
      durationDays: pkg.duration || 30,
      maxDuties: pkg.maxDuties || 0,
      minHours: pkg.minHours || 0,
      baseFare: pkg.baseFare || 0,
      extraPerHourRate: pkg.extraPerHourRate || 0,
      description: pkg.description || '',
    });
    setPackageModalError(null);
    setIsPackageModalOpen(true);
  };

  const closePackageModal = () => {
    setIsPackageModalOpen(false);
    setEditingPackage(null);
  };

  const handleSavePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingPackage(true);
    setPackageModalError(null);

    try {
      const payload: any = {
        category: packageForm.category,
        name: packageForm.name,
        duration: packageForm.durationDays === 0 ? 30 : packageForm.durationDays,
        maxDuties: packageForm.maxDuties,
        price: packageForm.price,
        description: packageForm.description,
        // The excess amount is not sent — the server works it out from the plan.
        minHours: packageForm.minHours,
        baseFare: packageForm.baseFare,
        extraPerHourRate: packageForm.extraPerHourRate,
      };

      payload.type = packageForm.type;

      let res;
      if (editingPackage) {
        res = await updateSubscriptionPlan(editingPackage.id, payload);
      } else {
        res = await createSubscriptionPlan(payload);
      }

      if (!res.success) {
        setPackageModalError(res.message || res.error || 'Failed to save package');
        return;
      }

      closePackageModal();
      await fetchPackages();
    } catch (error) {
      console.error('Error saving package:', error);
      setPackageModalError('Something went wrong. Please try again.');
    } finally {
      setIsSavingPackage(false);
    }
  };

  const handleTogglePackageStatus = async (pkg: SubscriptionPlan) => {
    const newStatus = pkg.isActive ? false : true;
    const action = newStatus ? 'activate' : 'deactivate';

    const confirmed = window.confirm(
      `Are you sure you want to ${action} "${pkg.name}"?`,
    );
    if (!confirmed) return;

    try {
      const res = await updateSubscriptionPlan(pkg.id, { isActive: newStatus });
      if (!res.success) {
        alert(res.message || res.error || `Failed to ${action} package`);
        return;
      }
      await fetchPackages();
    } catch (error) {
      console.error(`Error ${action}ing package:`, error);
      alert('Something went wrong. Please try again.');
    }
  };

  const openDeletePackageConfirm = (pkg: SubscriptionPlan) => {
    const catName = resolvePlanCategory(pkg);
    setConfirmConfig({
      isOpen: true,
      title: 'Delete Package',
      type: 'danger',
      confirmText: 'Delete Package',
      message: (
        <div>
          <p>
            Are you sure you want to delete{' '}
            <strong className="text-gray-900">
              {catName} ₹{pkg.price} ({pkg.name})
            </strong>
            ?
          </p>
          <p className="text-xs text-gray-500 mt-1.5">
            This action cannot be undone.
          </p>
        </div>
      ),
      onConfirm: async () => {
        closeConfirm();
        try {
          const res = await deleteSubscriptionPlan(pkg.id);
          if (!res.success) {
            setConfirmConfig({
              isOpen: true,
              title: 'Cannot Delete Package',
              type: 'info',
              confirmText: 'OK',
              message: res.message || res.error || 'Failed to delete package',
              onConfirm: () => closeConfirm(),
            });
            return;
          }
          setPackages((prev) => prev.filter((p) => p.id !== pkg.id));
          await fetchPackages();
        } catch (error) {
          console.error('Error deleting package:', error);
          alert('Something went wrong. Please try again.');
        }
      },
    });
  };

  const menuItems = [
    { id: 'BOOKINGS', label: 'Bookings', icon: FaClipboardList },
    { id: 'ROUTING_CONFIG', label: 'Routing Config', icon: FaClipboardList },
    { id: 'APPROVALS', label: 'Approvals', icon: FaCheckCircle },
    { id: 'CUSTOMERS', label: 'Customers', icon: FaUsers },
    { id: 'JOBS', label: 'Hiring', icon: FaClipboardList },
    { id: 'DRIVERS', label: 'Drivers', icon: FaCar },
    { id: 'LEADS', label: 'Leads', icon: FaBullseye },
    { id: 'OVERDUE_REPORT', label: 'Verification Report', icon: BiError },
    { id: 'LEAD_PACKAGES', label: 'Lead Packages', icon: FaBox },
    { id: 'LEAD_SUBSCRIPTIONS', label: 'Lead Subscriptions', icon: FaFileAlt },
    { id: 'PACKAGES', label: 'Packages', icon: FaBox },
    { id: 'SUBSCRIPTIONS', label: 'Driver Subscriptions', icon: FaFileAlt },
    { id: 'PRICING', label: 'Pricing', icon: FaMoneyBillWave },
    { id: 'PLATFORM_CHARGES', label: 'Platform Charges', icon: FaMoneyBillWave },
    { id: 'TOP_BANNER', label: 'Top Bar Offers', icon: FaBullseye },
    { id: 'SERVICE_AREAS', label: 'Service Areas', icon: FaMapMarkerAlt },
    { id: 'PAYMENTS', label: 'Payments', icon: FaCreditCard },
    { id: 'PAYMENT_LOGS', label: 'Payment Logs', icon: FaCreditCard },
    { id: 'REPORTS', label: 'Reports', icon: FaChartBar },
    { id: 'DELETED_ACCOUNTS', label: 'Deleted Accounts', icon: FaTrashAlt }
  ];

  // --------------- RENDER ---------------

  return (
    <div className="flex flex-col h-screen bg-gray-50 w-full">
      {/* Top Header with MAKE CALL SNP and Logout */}
      <div className="bg-[#FFFFFF] border-b border-[#E2E8F0] shadow-xs text-[#0F172A] h-16 flex items-center justify-between px-4 z-50 flex-shrink-0">
        <img src="/snp-logo-2.png" alt="MAKE CALL SNP" className="h-9 sm:h-10 w-auto object-contain" />
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-[#0F172A]">Admin User</span>
            <div className="relative">
              <div className="h-8 w-8 rounded-full flex items-center justify-center font-bold text-sm bg-[#F1F5F9] text-[#0F172A] border border-[#E2E8F0] ring-2 ring-[#009EFF]/20">
                A
              </div>
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-[#009EFF] rounded-full border-2 border-white" title="Active"></span>
            </div>
          </div>
          <button
            onClick={() => {
              setConfirmConfig({
                isOpen: true,
                title: 'Logout',
                message: 'Are you sure you want to logout?',
                type: 'info',
                confirmText: 'Logout',
                onConfirm: () => {
                  closeConfirm();
                  if (onLogout) onLogout();
                }
              });
            }}
            className="text-xs sm:text-sm bg-[#0F172A] hover:bg-[#1E293B] text-white font-bold px-4 py-2 rounded-full transition shadow-xs cursor-pointer active:scale-95"
          >
            Logout
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className={`fixed inset-y-0 left-0 top-16 z-30 w-64 bg-white border-r border-gray-200 transform transition-transform duration-300 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:z-auto lg:flex-shrink-0 lg:top-0`}>
          <div className="flex flex-col h-full">
            {/* Logo/Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-200">
              <h1 className="text-xl font-bold text-gray-900">Admin Portal</h1>
              <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-gray-500 hover:text-gray-700">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Menu Items */}
            <nav className="flex-1 overflow-y-auto p-4 space-y-1">
              {menuItems.map((item) => {
                const IconComponent = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleTabChange(item.id as any)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition ${activeTab === item.id
                      ? 'bg-[#0B192C] text-white'
                      : 'text-gray-700 hover:bg-gray-100'
                      }`}
                  >
                    <IconComponent className="text-lg" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>

        {/* Overlay for mobile */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden top-16"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-hidden lg:ml-0">
          {/* Top Bar */}
          <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between sticky top-0 z-20">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden text-gray-500 hover:text-gray-700"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <h2 className="text-lg font-bold text-gray-900">
              {menuItems.find(item => item.id === activeTab)?.label || 'Dashboard'}
            </h2>
            <div className="w-6"></div>
          </header>

          {/* Content Area */}
          <main className="flex-1 overflow-x-hidden overflow-y-auto">
            <div className="h-full">
              {activeTab === 'BOOKINGS' && <BookingWorkflow />}
              {activeTab === 'APPROVALS' && <PendingDriverApproval />}
              {activeTab === 'CUSTOMERS' && <Customer />}
              {activeTab === 'DRIVERS' && <Driver />}
              {activeTab === 'LEADS' && <Lead />}
              {activeTab === 'LEAD_PACKAGES' && <LeadPackage />}
              {activeTab === 'LEAD_SUBSCRIPTIONS' && <LeadSubscriptionList />}

              {activeTab === 'PACKAGES' && (
                <div className="p-4 md:p-6">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
                    <div>
                      <h3 className="font-bold text-lg text-gray-900">Manage Subscription Packages</h3>
                      <p className="text-xs text-gray-500 mt-0.5">Configure driver subscription plans and custom category groupings</p>
                    </div>
                    <div className="flex items-center gap-2 w-full md:w-auto">
                      <button
                        type="button"
                        className="flex-1 md:flex-initial bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 px-4 py-2.5 rounded-lg text-xs md:text-sm font-bold flex items-center justify-center gap-1.5 transition shadow-sm"
                        onClick={() => setShowCategoryMaster(true)}
                      >
                        <span>⚙</span> Category Master
                      </button>
                      <button
                        className="flex-1 md:flex-initial bg-[#0B192C] hover:bg-[#142942] text-white px-4 py-2.5 rounded-lg text-xs md:text-sm font-bold transition shadow-sm"
                        onClick={openAddPackageModal}
                      >
                        + Add Package
                      </button>
                    </div>
                  </div>

                  {packagesLoading && (
                    <p className="text-sm text-gray-500 mb-4">Loading packages...</p>
                  )}

                  <div className="flex flex-wrap gap-2 mb-6">
                    {['All', ...allCategories, ...(hasUncategorizedPackages ? ['Uncategorized'] : [])].map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setPackageCategoryFilter(cat)}
                        className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold transition ${packageCategoryFilter === cat
                          ? 'bg-[#0B192C] text-white'
                          : 'bg-white border border-gray-200 text-gray-600 hover:border-gray-400'
                          }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  {[...allCategories, ...(hasUncategorizedPackages ? ['Uncategorized'] : [])].map((category) => {
                    if (packageCategoryFilter !== 'All' && category !== packageCategoryFilter) return null;
                    const categoryPackages = packages
                      .filter((pkg) => resolvePlanCategory(pkg).toLowerCase() === category.toLowerCase())
                      .sort((a, b) => a.price - b.price);

                    if (categoryPackages.length === 0) return null;

                    return (
                      <div key={category} className="mb-8">
                        <h4 className="font-bold text-sm uppercase tracking-wider text-gray-500 mb-3">
                          {category}
                        </h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
                          {categoryPackages.map((pkg) => {
                            const catName = pkg.category || resolvePlanCategory(pkg);
                            return (
                              <div
                                key={pkg.id}
                                className="border border-gray-200 rounded-xl p-5 hover:shadow-md transition bg-white"
                              >
                                <div className="flex justify-between items-start mb-2">
                                  <div>
                                    <h4 className="font-bold text-lg">{catName} ₹{pkg.price}</h4>
                                  </div>
                                  <span className="bg-gray-100 text-xs font-bold px-2 py-1 rounded">
                                    {pkg.type === 'BOTH' ? 'LOCAL + OUTSTATION' : pkg.type || 'N/A'}
                                  </span>
                                </div>

                                <p className="text-sm font-semibold text-gray-700 mb-2">{pkg.name}</p>
                                <p className="text-sm text-gray-500 mb-4">{pkg.description}</p>
                                <div className="flex justify-between items-center border-t border-gray-100 pt-3">
                                  <p className="text-xs text-gray-500">
                                    Duration: {pkg.duration === 36500 ? 'Unlimited' : `${pkg.duration} days`}
                                    {pkg.maxDuties ? ` | Max Duty: ${pkg.maxDuties}` : ''}
                                    {(pkg as any).minHours > 0 && (
                                      <span> | Min: {(pkg as any).minHours}hr ₹{(pkg as any).extraPerHourRate}/hr</span>
                                    )}
                                  </p>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      className={`px-3 py-1 text-xs font-bold rounded cursor-pointer ${pkg.isActive
                                        ? 'text-green-600 bg-green-50 hover:bg-green-100'
                                        : 'text-red-600 bg-red-50 hover:bg-red-100'
                                        }`}
                                      onClick={() => handleTogglePackageStatus(pkg)}
                                    >
                                      {pkg.isActive ? 'Active' : 'Inactive'}
                                    </button>
                                    <button
                                      className="px-3 py-1 text-xs font-bold text-black bg-gray-100 rounded hover:bg-gray-200 cursor-pointer"
                                      onClick={() => openEditPackageModal(pkg)}
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      title="Delete package"
                                      className="px-2.5 py-1 text-xs font-bold text-red-600 bg-red-50 rounded hover:bg-red-100 transition cursor-pointer inline-flex items-center gap-1"
                                      onClick={() => openDeletePackageConfirm(pkg)}
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {activeTab === 'SUBSCRIPTIONS' && (
                <div className="p-4 md:p-6">
                  <SubscriptionList />
                </div>
              )}

              {activeTab === 'PRICING' && <PricingManagement />}
              {activeTab === 'SERVICE_AREAS' && <ServiceAreaManagement />}
              {activeTab === 'REPORTS' && <Reports />}
              {activeTab === 'ROUTING_CONFIG' && <BookingRoutingConfig />}
              {activeTab === 'OVERDUE_REPORT' && <OverdueReport />}
              {activeTab === 'DELETED_ACCOUNTS' && <AdminDeletedAccounts />}
              {activeTab === 'JOBS' && <AdminJobRequirements />}
              {activeTab === 'PAYMENT_LOGS' && <PaymentLogs />}
              {activeTab === 'PLATFORM_CHARGES' && <AdminPlatformCharges />}
              {activeTab === 'TOP_BANNER' && <AdminTopBanner />}

              {activeTab === 'PAYMENTS' && (
                <>
                  <div className="md:hidden p-4 space-y-4">
                    {paymentData.data.map((pay: any) => (
                      <div
                        key={pay.id}
                        className="border border-gray-200 rounded-xl p-4 shadow-sm bg-white"
                      >
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-sm font-bold text-gray-900">{pay.type}</span>
                          <span className="text-[10px] font-bold text-green-600 bg-green-50 px-2 py-1 rounded">
                            {pay.status}
                          </span>
                        </div>
                        <div className="flex justify-between items-end">
                          <div className="text-xs text-gray-500 space-y-1">
                            <p className="font-medium text-gray-900">{pay.date}</p>
                            <p>
                              User: <span className="font-mono">{pay.userId}</span>
                            </p>
                          </div>
                          <p className="font-bold text-xl">₹{pay.amount}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="hidden md:block overflow-x-auto">
                    <div className="min-w-full inline-block align-middle">
                      <div className="overflow-x-auto">
                        <table className="min-w-full text-left">
                          <thead className="bg-gray-50 border-b border-gray-100">
                            <tr>
                              <th className="px-8 py-5 text-xs font-bold text-gray-400 uppercase tracking-wider">
                                Date
                              </th>
                              <th className="px-8 py-5 text-xs font-bold text-gray-400 uppercase tracking-wider">
                                User ID
                              </th>
                              <th className="px-8 py-5 text-xs font-bold text-gray-400 uppercase tracking-wider">
                                Type
                              </th>
                              <th className="px-8 py-5 text-xs font-bold text-gray-400 uppercase tracking-wider">
                                Amount
                              </th>
                              <th className="px-8 py-5 text-right text-xs font-bold text-gray-400 uppercase tracking-wider">
                                Status
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {paymentData.data.map((pay: any) => (
                              <tr key={pay.id} className="hover:bg-gray-50/50">
                                <td className="px-8 py-5 text-sm font-medium">{pay.date}</td>
                                <td className="px-8 py-5 text-sm text-gray-500">{pay.userId}</td>
                                <td className="px-8 py-5 text-sm font-bold">{pay.type}</td>
                                <td className="px-8 py-5 text-sm">₹{pay.amount}</td>
                                <td className="px-8 py-5 text-right">
                                  <span className="text-xs font-bold text-green-600 bg-green-50 px-2 py-1 rounded">
                                    {pay.status}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                  <PaginationControls
                    total={paymentData.total}
                    totalPages={paymentData.totalPages}
                  />
                </>
              )}
            </div>
          </main>
        </div>
      </div>

      {/* ADD / EDIT PACKAGE MODAL */}
      {isPackageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl mx-4">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900">
                {editingPackage ? 'Edit Package' : 'Add Package'}
              </h3>
              <button
                onClick={closePackageModal}
                className="text-gray-400 hover:text-gray-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSavePackage} className="px-6 py-4 space-y-4">
              {packageModalError && (
                <p className="text-xs text-red-500">{packageModalError}</p>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1">
                  Category
                </label>
                <select
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B192C]/5 bg-white"
                  value={packageForm.category}
                  onChange={(e) => {
                    const newCat = e.target.value;
                    setPackageForm((prev) => ({
                      ...prev,
                      category: newCat,
                    }));
                  }}
                  required
                >
                  <option value="" disabled>Select category</option>
                  {allCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                  {packageForm.category === 'Uncategorized' && (
                    <option value="Uncategorized">Uncategorized</option>
                  )}
                </select>
              </div>

              <label className="block text-xs font-bold text-gray-500 uppercase">
                Name
                <input
                  type="text"
                  className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B192C]/5"
                  value={packageForm.name}
                  onChange={(e) =>
                    setPackageForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  required
                />
              </label>

              <label className="block text-xs font-bold text-gray-500 uppercase">
                Type
                <select
                  className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B192C]/5 bg-white"
                  value={packageForm.type}
                  onChange={(e) => {
                    const nextType = e.target.value as SubscriptionType;
                    setPackageForm((prev) => ({ ...prev, type: nextType }));
                  }}
                  required
                >
                  <option value="LOCAL">LOCAL</option>
                  <option value="OUTSTATION">OUTSTATION</option>
                  <option value="BOTH">BOTH (Local + Outstation)</option>
                </select>
              </label>

              <div className="grid grid-cols-2 gap-4">
                <label className="block text-xs font-bold text-gray-500 uppercase">
                  Price (₹)
                  <input
                    type="number"
                    min={0}
                    className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B192C]/5"
                    value={packageForm.price || ''}
                    placeholder="0"
                    onChange={(e) =>
                      setPackageForm((prev) => ({
                        ...prev,
                        price: Number(e.target.value),
                      }))
                    }
                    required
                  />
                </label>

                <div className="block text-xs font-bold text-gray-500 uppercase">
                  <div className="flex justify-between items-center mb-1">
                    <span>Duration (days)</span>
                    <label className="flex items-center gap-1 text-[10px] text-gray-500 font-normal cursor-pointer">
                      <input
                        type="checkbox"
                        checked={packageForm.durationDays === 36500}
                        onChange={(e) =>
                          setPackageForm((prev) => ({
                            ...prev,
                            durationDays: e.target.checked ? 36500 : 30,
                          }))
                        }
                      />
                      Unlimited
                    </label>
                  </div>
                  <input
                    type="number"
                    min={1}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B192C]/5 disabled:bg-gray-100 disabled:text-gray-400"
                    value={packageForm.durationDays === 36500 ? '' : (packageForm.durationDays || '')}
                    placeholder={packageForm.durationDays === 36500 ? 'Unlimited' : '30'}
                    disabled={packageForm.durationDays === 36500}
                    onChange={(e) =>
                      setPackageForm((prev) => ({
                        ...prev,
                        durationDays: e.target.value === '' ? 0 : Number(e.target.value),
                      }))
                    }
                    required={packageForm.durationDays !== 36500}
                  />
                </div>
                <label className="block text-xs font-bold text-gray-500 uppercase">
                  Max Duties
                  <input
                    type="number"
                    min={0}
                    className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B192C]/5"
                    value={packageForm.maxDuties || ''}
                    placeholder="0"
                    onChange={(e) =>
                      setPackageForm((prev) => ({
                        ...prev,
                        maxDuties: Number(e.target.value),
                      }))
                    }
                  />
                </label>
              </div>

              <label className="block text-xs font-bold text-gray-500 uppercase">
                Description
                <textarea
                  rows={3}
                  className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B192C]/5 resize-none"
                  value={packageForm.description}
                  placeholder="LOCAL : MINI 4 HOUR 450 EXTRA PER HOUR 90/-"
                  onChange={(e) => {
                    const description = e.target.value;
                    setPackageForm((prev) => ({ ...prev, description }));
                  }}
                />
              </label>

              {/* The excess amount has no field — it is worked out per ride.
                  Min Rate is the fare for the min hours: "MINI 4 HOUR 450". */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="block text-xs font-bold text-gray-500 uppercase">
                  Min Hours
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B192C]/5"
                    value={packageForm.minHours || ''}
                    onChange={(e) => {
                      const minHours = Number(e.target.value) || 0;
                      setPackageForm((prev) => ({ ...prev, minHours }));
                    }}
                  />
                </label>

                <label className="block text-xs font-bold text-gray-500 uppercase">
                  Min Rate (₹)
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B192C]/5"
                    value={packageForm.baseFare || ''}
                    onChange={(e) => {
                      const baseFare = Number(e.target.value) || 0;
                      setPackageForm((prev) => ({ ...prev, baseFare }));
                    }}
                  />
                </label>

                <label className="block text-xs font-bold text-gray-500 uppercase">
                  Extra/Hr Rate (₹)
                  <input
                    type="number"
                    min={0}
                    placeholder="0"
                    className="mt-1 w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B192C]/5"
                    value={packageForm.extraPerHourRate || ''}
                    onChange={(e) => {
                      const extraPerHourRate = Number(e.target.value) || 0;
                      setPackageForm((prev) => ({ ...prev, extraPerHourRate }));
                    }}
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 mt-2">
                <button
                  type="button"
                  onClick={closePackageModal}
                  className="px-4 py-2 text-xs font-bold text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingPackage}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#0B192C] rounded-lg disabled:opacity-60"
                >
                  {isSavingPackage ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CATEGORY MASTER MODAL */}
      {showCategoryMaster && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden animate-scale-up">
            <div className="flex items-center justify-between px-6 py-4 bg-[#0B192C] text-white">
              <div className="flex items-center gap-2">
                <span className="text-lg">🏷️</span>
                <div>
                  <h3 className="text-base font-bold text-white">Subscription Category Master</h3>
                  <p className="text-xs text-gray-300">Manage categories &amp; display order for Admin &amp; Driver portals</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCategoryMaster(false);
                  setCategoryMasterError('');
                  setCategoryMasterSuccess('');
                  setNewCategoryInput('');
                  setEditingCategory(null);
                  setEditingCategoryInput('');
                  handleResetCategoryOrderDrafts();
                }}
                className="text-gray-300 hover:text-white text-lg font-bold p-1 rounded hover:bg-white/10 transition"
              >
                ✕
              </button>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {/* Add New Category form */}
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
                <label className="block text-xs font-bold text-gray-700 uppercase mb-1.5">
                  Add New Category
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newCategoryInput}
                    onChange={(e) => {
                      setNewCategoryInput(e.target.value);
                      if (categoryMasterError) setCategoryMasterError('');
                      if (categoryMasterSuccess) setCategoryMasterSuccess('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCategory(newCategoryInput);
                      }
                    }}
                    placeholder="e.g. Silver, Silver Plus, Gold, Gold Plus..."
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#0B192C] bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddCategory(newCategoryInput)}
                    disabled={isCategoryMutating}
                    className="bg-[#0B192C] hover:bg-[#142942] text-white px-4 py-2 rounded-lg text-xs font-bold transition whitespace-nowrap disabled:opacity-60"
                  >
                    + Add
                  </button>
                </div>
                {categoryMasterError && (
                  <p className="text-xs text-red-500 font-medium mt-2">{categoryMasterError}</p>
                )}
                {categoryMasterSuccess && (
                  <p className="text-xs text-emerald-600 font-medium mt-2">{categoryMasterSuccess}</p>
                )}
              </div>

              {/* Existing Categories list */}
              <div>
                <div className="flex flex-wrap justify-between items-center gap-2 mb-2.5">
                  <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider">
                    All Categories ({allCategories.length})
                  </h4>
                  <span className="text-[11px] text-gray-400">Set order # or use ↑↓ arrows (applies to Admin &amp; Driver)</span>
                </div>

                {isOrderDirty && (
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                    <span className="text-xs font-semibold text-amber-800">
                      Order numbers changed. Save to apply to Admin &amp; Driver portals.
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isCategoryMutating}
                        onClick={handleResetCategoryOrderDrafts}
                        className="px-2.5 py-1 text-xs font-bold text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-md transition disabled:opacity-50"
                      >
                        Reset
                      </button>
                      <button
                        type="button"
                        disabled={isCategoryMutating}
                        onClick={handleSaveCategoryOrder}
                        className="px-3 py-1 text-xs font-bold text-white bg-[#0B192C] hover:bg-[#142942] rounded-md transition disabled:opacity-50"
                      >
                        {isCategoryMutating ? 'Saving...' : 'Save Order'}
                      </button>
                    </div>
                  </div>
                )}

                <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden bg-white">
                  {allCategories.length === 0 ? (
                    <div className="p-6 text-center text-xs text-gray-500">
                      No categories yet. Add a category above to get started.
                    </div>
                  ) : (
                    allCategories.map((cat, index) => {
                      const isDefault = DEFAULT_PACKAGE_CATEGORIES.includes(cat);
                      const isSelected = packageForm.category === cat;
                      const isEditing = editingCategory === cat;
                      const pkgCount = packages.filter(
                        (p) => resolvePlanCategory(p).toLowerCase() === cat.toLowerCase(),
                      ).length;

                      return (
                        <div
                          key={cat}
                          className={`p-3.5 flex items-center justify-between gap-3 transition ${isSelected ? 'bg-blue-50/60' : 'hover:bg-gray-50'
                            }`}
                        >
                          {isEditing ? (
                            <div className="flex items-center gap-2 w-full">
                              <input
                                type="text"
                                autoFocus
                                value={editingCategoryInput}
                                onChange={(e) => {
                                  setEditingCategoryInput(e.target.value);
                                  if (categoryMasterError) setCategoryMasterError('');
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleRenameCategory(cat, editingCategoryInput);
                                  } else if (e.key === 'Escape') {
                                    setEditingCategory(null);
                                    setEditingCategoryInput('');
                                    setCategoryMasterError('');
                                  }
                                }}
                                disabled={isCategoryMutating}
                                className="flex-1 min-w-0 border border-gray-300 rounded-lg px-3 py-1.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#0B192C] bg-white"
                              />
                              <button
                                type="button"
                                disabled={isCategoryMutating}
                                onClick={() => handleRenameCategory(cat, editingCategoryInput)}
                                className="px-3 py-1.5 bg-[#0B192C] hover:bg-[#142942] text-white text-xs font-bold rounded-md transition disabled:opacity-60"
                              >
                                {isCategoryMutating ? 'Saving...' : 'Save'}
                              </button>
                              <button
                                type="button"
                                disabled={isCategoryMutating}
                                onClick={() => {
                                  setEditingCategory(null);
                                  setEditingCategoryInput('');
                                  setCategoryMasterError('');
                                }}
                                className="px-2.5 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold rounded-md transition"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <>
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="flex items-center gap-1 shrink-0" title="Display order">
                                  <input
                                    type="number"
                                    min={1}
                                    value={categoryOrderDrafts[cat] ?? String(index + 1)}
                                    onChange={(e) => handleOrderDraftChange(cat, e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleSaveCategoryOrder();
                                      }
                                    }}
                                    disabled={isCategoryMutating}
                                    aria-label={`Order for ${cat}`}
                                    className="w-11 text-center border border-gray-300 rounded-md py-1 px-1 text-xs font-bold text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#0B192C] disabled:opacity-50"
                                  />
                                  <div className="flex flex-col gap-0.5">
                                    <button
                                      type="button"
                                      title="Move up"
                                      aria-label={`Move ${cat} up`}
                                      disabled={isCategoryMutating || index === 0}
                                      onClick={() => handleMoveCategory(index, -1)}
                                      className="p-0.5 text-gray-400 hover:text-[#0B192C] hover:bg-gray-100 rounded disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-gray-400 transition"
                                    >
                                      <FaArrowUp className="w-2.5 h-2.5" />
                                    </button>
                                    <button
                                      type="button"
                                      title="Move down"
                                      aria-label={`Move ${cat} down`}
                                      disabled={isCategoryMutating || index === allCategories.length - 1}
                                      onClick={() => handleMoveCategory(index, 1)}
                                      className="p-0.5 text-gray-400 hover:text-[#0B192C] hover:bg-gray-100 rounded disabled:opacity-25 disabled:hover:bg-transparent disabled:hover:text-gray-400 transition"
                                    >
                                      <FaArrowDown className="w-2.5 h-2.5" />
                                    </button>
                                  </div>
                                </div>
                                <span
                                  className={`w-2 h-2 rounded-full shrink-0 ${isSelected ? 'bg-[#0B192C]' : 'bg-gray-300'
                                    }`}
                                />
                                <div className="truncate">
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-sm text-gray-900 truncate">{cat}</span>
                                    {isDefault ? (
                                      <span className="bg-gray-100 text-gray-600 text-[10px] font-semibold px-1.5 py-0.5 rounded">
                                        Default
                                      </span>
                                    ) : (
                                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-semibold px-1.5 py-0.5 rounded">
                                        Custom
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-xs text-gray-500">
                                    {pkgCount} {pkgCount === 1 ? 'package' : 'packages'} assigned
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {isPackageModalOpen && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPackageForm((prev) => ({
                                        ...prev,
                                        category: cat,
                                      }));
                                      setShowCategoryMaster(false);
                                    }}
                                    className={`px-3 py-1 text-xs font-bold rounded-md transition ${isSelected
                                        ? 'bg-[#0B192C] text-white'
                                        : 'bg-gray-100 hover:bg-gray-200 text-gray-800'
                                      }`}
                                  >
                                    {isSelected ? '✓ Selected' : 'Select'}
                                  </button>
                                )}
                                {!isDefault && (
                                  <>
                                    <button
                                      type="button"
                                      title="Edit category name"
                                      disabled={isCategoryMutating}
                                      onClick={() => {
                                        setEditingCategory(cat);
                                        setEditingCategoryInput(cat);
                                        setCategoryMasterError('');
                                      }}
                                      className="p-1.5 text-gray-400 hover:text-[#0B192C] rounded hover:bg-gray-100 transition disabled:opacity-50"
                                    >
                                      <FaEdit className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      title="Delete category"
                                      disabled={isCategoryMutating}
                                      onClick={() => handleDeleteCategory(cat)}
                                      className="p-1.5 text-gray-400 hover:text-red-600 rounded hover:bg-red-50 transition disabled:opacity-50"
                                    >
                                      <FaTrashAlt className="w-3.5 h-3.5" />
                                    </button>
                                  </>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            <div className="px-6 py-3.5 bg-gray-50 border-t border-gray-100 flex justify-end gap-2">
              {isOrderDirty && (
                <button
                  type="button"
                  disabled={isCategoryMutating}
                  onClick={handleSaveCategoryOrder}
                  className="px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition disabled:opacity-60"
                >
                  {isCategoryMutating ? 'Saving...' : 'Save Order'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setShowCategoryMaster(false);
                  setCategoryMasterError('');
                  setCategoryMasterSuccess('');
                  setNewCategoryInput('');
                  setEditingCategory(null);
                  setEditingCategoryInput('');
                  handleResetCategoryOrderDrafts();
                }}
                className="px-5 py-2 text-xs font-bold text-white bg-[#0B192C] hover:bg-[#142942] rounded-lg transition"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal {...confirmConfig} onCancel={closeConfirm} />
    </div >
  );
};

export default AdminPortal;
