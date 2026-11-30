import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { signInWithPopup, signOut, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import {
  Search,
  ShoppingBag,
  MapPin,
  Upload,
  CheckCircle2,
  Plus,
  Minus,
  Trash2,
  Heart,
  FileText,
  Truck,
  Stethoscope,
  ShieldCheck,
  Bell,
  User,
  LogOut,
  X,
  Printer,
  ArrowRight,
  SlidersHorizontal,
} from 'lucide-react';
import { auth, googleAuthProvider } from './lib/firebase';
import {
  UserRole,
  UserProfile,
  Category,
  Product,
  MedicineBatch,
  InventoryMovement,
  Supplier,
  Purchase,
  DeliveryArea,
  DeliveryStaffMember,
  Doctor,
  Appointment,
  Coupon,
  Order,
  Prescription,
  PosSale,
  StoreSettings,
  StaffMember,
  NotificationItem,
  CustomerAddress,
  CartItem,
  DeliveryCheckResult,
} from './types';
import { BrandLogo, SafeImage } from './components/BrandLogo';
import { InvoiceModal, PrintableInvoiceData } from './components/InvoiceModal';
import { PosTerminalView } from './components/PosTerminalView';
import { DoctorPortalView } from './components/DoctorPortalView';
import { AdminDashboardView } from './components/AdminDashboardView';

type ActiveView =
  | 'HOME'
  | 'MEDICINES'
  | 'DOCTORS'
  | 'DELIVERY'
  | 'PRESCRIPTION_UPLOAD'
  | 'POS_TERMINAL'
  | 'MY_ACCOUNT'
  | 'ADMIN_ERP'
  | 'ABOUT_CONTACT';

const HERO_IMAGE = '/src/assets/images/hero_pharmacy_store_1794674723837.jpg';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('HOME');
  const [loading, setLoading] = useState<boolean>(true);

  // Auth & Strict 2-Admin ID Gate State
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [idToken, setIdToken] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [activeRole, setActiveRole] = useState<UserRole>('CUSTOMER');
  const [verifiedAdminSession, setVerifiedAdminSession] = useState<{
    adminId: string;
    email: string;
    fullName: string;
  } | null>(null);
  const [adminLoginForm, setAdminLoginForm] = useState({
    adminIdOrEmail: '',
    password: '',
  });
  const [adminLoginError, setAdminLoginError] = useState<string | null>(null);
  const [adminLoggingIn, setAdminLoggingIn] = useState(false);

  // Database Entities State
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [batches, setBatches] = useState<MedicineBatch[]>([]);
  const [movements, setMovements] = useState<InventoryMovement[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [deliveryAreas, setDeliveryAreas] = useState<DeliveryArea[]>([]);
  const [deliveryStaff, setDeliveryStaff] = useState<DeliveryStaffMember[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [posSales, setPosSales] = useState<PosSale[]>([]);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);

  // Catalogue Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [maxPriceFilter, setMaxPriceFilter] = useState<number>(2500);
  const [sortBy, setSortBy] = useState<'FEATURED' | 'PRICE_LOW' | 'PRICE_HIGH' | 'DISCOUNT'>(
    'FEATURED'
  );
  const [selectedProductModal, setSelectedProductModal] = useState<Product | null>(null);

  // Shopping Cart & Wishlist
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlistIds, setWishlistIds] = useState<number[]>([1, 6, 8]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [couponInput, setCouponInput] = useState('MEDIZONE15');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);

  // PIN Code & Area Delivery Checker State
  const [pincodeInput, setPincodeInput] = useState('711405');
  const [selectedAreaName, setSelectedAreaName] = useState('Domjur');
  const [deliveryCheck, setDeliveryCheck] = useState<DeliveryCheckResult | null>(null);

  // Checkout Form State
  const [checkoutName, setCheckoutName] = useState('');
  const [checkoutMobile, setCheckoutMobile] = useState('+91 98304 57210');
  const [checkoutAddress, setCheckoutAddress] = useState(
    'Near Domjur Sasthitala Bazar, Howrah'
  );
  const [checkoutSlot, setCheckoutSlot] = useState('Today 4:00 PM - 7:00 PM');
  const [checkoutPaymentMethod, setCheckoutPaymentMethod] = useState<
    'UPI' | 'CARD' | 'NET_BANKING' | 'COD' | 'RAZORPAY'
  >('UPI');
  const [checkoutRxFile, setCheckoutRxFile] = useState<{
    fileName: string;
    fileType: string;
    fileDataUrl: string;
    doctorName: string;
  } | null>(null);
  const [checkoutFeedback, setCheckoutFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
    orderNumber?: string;
  } | null>(null);
  const [placingOrder, setPlacingOrder] = useState(false);

  // Standalone Prescription Upload State
  const [rxCustomerName, setRxCustomerName] = useState('');
  const [rxMobile, setRxMobile] = useState('+91 ');
  const [rxDoctorName, setRxDoctorName] = useState('');
  const [rxNotes, setRxNotes] = useState('');
  const [rxFileData, setRxFileData] = useState<{
    fileName: string;
    fileType: string;
    fileDataUrl: string;
  } | null>(null);
  const [rxUploadStatus, setRxUploadStatus] = useState<string | null>(null);

  // Modals (Printable Invoice, Notifications, Legal Policy, Auth Modal)
  const [activeInvoice, setActiveInvoice] = useState<PrintableInvoiceData | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [legalModal, setLegalModal] = useState<'PRIVACY' | 'TERMS' | 'REFUND' | null>(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [regForm, setRegForm] = useState({
    fullName: '',
    mobile: '+91 ',
    email: '',
    password: '',
  });

  // Load Bootstrap Data from PostgreSQL
  const fetchBootstrapData = useCallback(
    async (tokenOverride?: string | null) => {
      try {
        const tokenToUse = tokenOverride !== undefined ? tokenOverride : idToken;
        const headers: Record<string, string> = {};
        if (tokenToUse) {
          headers['Authorization'] = `Bearer ${tokenToUse}`;
        }
        const res = await fetch('/api/bootstrap', { headers });
        const data = await res.json();
        if (res.ok) {
          setSettings(data.storeSettings);
          setCategories(data.categories || []);
          setProducts(data.products || []);
          setBatches(data.batches || []);
          setMovements(data.inventoryMovements || []);
          setSuppliers(data.suppliers || []);
          setPurchases(data.purchases || []);
          setDeliveryAreas(data.deliveryAreas || []);
          setDeliveryStaff(data.deliveryStaff || []);
          setDoctors(data.doctors || []);
          setAppointments(data.appointments || []);
          setCoupons(data.coupons || []);
          setOrders(data.orders || []);
          setPrescriptions(data.prescriptions || []);
          setPosSales(data.posSales || []);
          setStaffList(data.staff || []);
          setNotifications(data.notifications || []);
          setAddresses(data.addresses || []);

          if (data.currentUserProfile) {
            setUserProfile(data.currentUserProfile);
            setCheckoutName((prev) => prev || data.currentUserProfile.fullName);
            setRxCustomerName((prev) => prev || data.currentUserProfile.fullName);

            const emailLower = (data.currentUserProfile.email || '').trim().toLowerCase();
            const allowedList: string[] = data.authorizedAdminEmails || [
              'tanmoydari4@gmail.com',
              'admin@mashitalamedizone.in',
            ];
            if (allowedList.includes(emailLower)) {
              setVerifiedAdminSession({
                adminId: emailLower === 'tanmoydari4@gmail.com' ? 'MSM-ADMIN-01' : 'MSM-ADMIN-02',
                email: emailLower,
                fullName: data.currentUserProfile.fullName,
              });
              setActiveRole('SUPER_ADMIN');
            }
          }
        }
      } catch (err) {
        console.error('Error loading pharmacy data:', err);
      } finally {
        setLoading(false);
      }
    },
    [idToken]
  );

  // Listen to Firebase Auth State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        const token = await user.getIdToken();
        setIdToken(token);
        setCheckoutName((prev) => prev || user.displayName || '');
        setRxCustomerName((prev) => prev || user.displayName || '');
        await fetchBootstrapData(token);
      } else {
        setIdToken(null);
        await fetchBootstrapData(null);
      }
    });
    return () => unsubscribe();
  }, [fetchBootstrapData]);

  // Verify PIN Code & Delivery Eligibility on Backend
  const checkDeliveryOnServer = useCallback(
    async (pin: string, area: string, currentSubtotal: number) => {
      try {
        const res = await fetch('/api/delivery/check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            pincode: pin,
            areaName: area,
            subtotal: currentSubtotal,
          }),
        });
        const data = await res.json();
        if (res.ok) {
          setDeliveryCheck(data);
        }
      } catch (err) {
        console.error('Delivery check error:', err);
      }
    },
    []
  );

  // Cart Calculations
  const cartSummary = useMemo(() => {
    let subtotal = 0;
    let mrpTotal = 0;
    let taxTotal = 0;
    let requiresRx = false;

    for (const item of cart) {
      const price = Number(item.product.sellingPrice) * item.quantity;
      const mrp = Number(item.product.mrp) * item.quantity;
      const gst = price - price / (1 + Number(item.product.gstPercent || 12) / 100);
      subtotal += price;
      mrpTotal += mrp;
      taxTotal += gst;
      if (item.product.prescriptionRequired) {
        requiresRx = true;
      }
    }

    let couponDiscount = 0;
    if (appliedCoupon && subtotal >= Number(appliedCoupon.minOrderAmount)) {
      if (appliedCoupon.discountType === 'PERCENTAGE') {
        couponDiscount = Math.min(
          Number(appliedCoupon.maxDiscount),
          (subtotal * Number(appliedCoupon.discountValue)) / 100
        );
      } else {
        couponDiscount = Math.min(
          Number(appliedCoupon.maxDiscount),
          Number(appliedCoupon.discountValue)
        );
      }
    }

    const deliveryCharge = deliveryCheck?.serviceable ? deliveryCheck.deliveryCharge : 0;
    const grandTotal = Math.max(0, subtotal - couponDiscount + deliveryCharge);

    return {
      subtotal,
      mrpTotal,
      taxTotal,
      couponDiscount,
      deliveryCharge,
      grandTotal,
      requiresRx,
      itemCount: cart.reduce((acc, i) => acc + i.quantity, 0),
    };
  }, [cart, appliedCoupon, deliveryCheck]);

  useEffect(() => {
    checkDeliveryOnServer(
      pincodeInput,
      selectedAreaName,
      cartSummary.subtotal - cartSummary.couponDiscount
    );
  }, [pincodeInput, selectedAreaName, cartSummary.subtotal, cartSummary.couponDiscount, checkDeliveryOnServer]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchesCat =
        selectedCategory === 'ALL' || p.categoryName.toLowerCase() === selectedCategory.toLowerCase();
      const matchesPrice = Number(p.sellingPrice) <= maxPriceFilter;
      const matchesQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.genericName.toLowerCase().includes(q) ||
        p.brandName.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q);
      return matchesCat && matchesPrice && matchesQuery;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'PRICE_LOW') return Number(a.sellingPrice) - Number(b.sellingPrice);
      if (sortBy === 'PRICE_HIGH') return Number(b.sellingPrice) - Number(a.sellingPrice);
      if (sortBy === 'DISCOUNT') return b.discountPercent - a.discountPercent;
      return Number(b.isBestSeller) - Number(a.isBestSeller);
    });
  }, [products, searchQuery, selectedCategory, maxPriceFilter, sortBy]);

  // Cart Actions
  const addToCart = (product: Product, qty = 1) => {
    if (product.availableStock <= 0) return;
    setCart((prev) => {
      const found = prev.find((i) => i.product.id === product.id);
      if (found) {
        const nextQty = Math.min(product.availableStock, found.quantity + qty);
        return prev.map((i) => (i.product.id === product.id ? { ...i, quantity: nextQty } : i));
      }
      return [...prev, { product, quantity: Math.min(product.availableStock, qty) }];
    });
  };

  const updateCartQuantity = (productId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (i.product.id !== productId) return i;
          const next = Math.min(i.product.availableStock, i.quantity + delta);
          return { ...i, quantity: next };
        })
        .filter((i) => i.quantity > 0)
    );
  };

  const handleApplyCoupon = () => {
    const code = couponInput.trim().toUpperCase();
    const found = coupons.find((c) => c.code.toUpperCase() === code && c.isActive);
    if (found) {
      setAppliedCoupon(found);
      setCheckoutFeedback({
        type: 'success',
        text: `Coupon ${found.code} applied! (${found.description})`,
      });
    } else {
      setCheckoutFeedback({
        type: 'error',
        text: `Invalid or expired coupon code "${code}". Try MEDIZONE15 or FIRSTCARE50.`,
      });
    }
  };

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'CHECKOUT' | 'STANDALONE'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : HERO_IMAGE;
      if (target === 'CHECKOUT') {
        setCheckoutRxFile({
          fileName: file.name,
          fileType: file.type || 'image/jpeg',
          fileDataUrl: dataUrl,
          doctorName: 'Uploaded Doctor Prescription',
        });
      } else {
        setRxFileData({
          fileName: file.name,
          fileType: file.type || 'image/jpeg',
          fileDataUrl: dataUrl,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (cartSummary.requiresRx && !checkoutRxFile) {
      setCheckoutFeedback({
        type: 'error',
        text: 'One or more medicines in your cart require a valid Doctor Prescription (Schedule H). Please attach a JPG, PNG, or PDF prescription before placing the order.',
      });
      return;
    }

    setPlacingOrder(true);
    setCheckoutFeedback(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (idToken) headers['Authorization'] = `Bearer ${idToken}`;

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          uid: firebaseUser?.uid || userProfile?.uid || 'guest-customer',
          customerName: checkoutName.trim() || 'Valued Patient',
          customerMobile: checkoutMobile.trim() || '+91 98304 57210',
          deliveryAddress: checkoutAddress.trim(),
          pincode: pincodeInput.trim(),
          deliveryArea: selectedAreaName,
          couponCode: appliedCoupon?.code || '',
          paymentMethod: checkoutPaymentMethod,
          deliverySlot: checkoutSlot,
          prescriptionData: checkoutRxFile,
          items: cart.map((c) => ({
            productId: c.product.id,
            quantity: c.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Order placement failed');
      }

      const invoiceData: PrintableInvoiceData = {
        invoiceNumber: data.invoiceNumber,
        invoiceType: 'ONLINE',
        date: new Date().toLocaleString('en-IN'),
        customerName: checkoutName.trim() || 'Valued Patient',
        customerMobile: checkoutMobile.trim(),
        customerAddress: `${checkoutAddress.trim()}, ${selectedAreaName} - ${pincodeInput}`,
        paymentMethod: checkoutPaymentMethod,
        subtotal: cartSummary.subtotal - cartSummary.taxTotal,
        discountAmount: cartSummary.couponDiscount,
        deliveryCharge: cartSummary.deliveryCharge,
        gstAmount: cartSummary.taxTotal,
        totalAmount: cartSummary.grandTotal,
        items: cart.map((c) => ({
          name: c.product.name,
          batchNumber: c.product.batchNumber,
          expiryDate: c.product.expiryDate,
          hsnCode: c.product.hsnCode,
          quantity: c.quantity,
          mrp: Number(c.product.mrp),
          unitPrice: Number(c.product.sellingPrice),
          gstPercent: c.product.gstPercent,
          total: Number(c.product.sellingPrice) * c.quantity,
        })),
      };

      setCart([]);
      setCheckoutRxFile(null);
      await fetchBootstrapData();
      setCheckoutFeedback({
        type: 'success',
        text: cartSummary.requiresRx
          ? `Order ${data.order.orderNumber} received! Status: "Prescription Review" (Registered Pharmacist will verify your prescription before dispensing).`
          : `Order ${data.order.orderNumber} confirmed! Free/Area delivery scheduled for ${selectedAreaName}.`,
        orderNumber: data.order.orderNumber,
      });
      setActiveInvoice(invoiceData);
    } catch (err: any) {
      setCheckoutFeedback({
        type: 'error',
        text: err.message || 'Could not complete order',
      });
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleStandalonePrescriptionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rxFileData) {
      setRxUploadStatus('Please select a prescription file (JPG, PNG, or PDF) first.');
      return;
    }
    try {
      const res = await fetch('/api/prescriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          uid: firebaseUser?.uid || userProfile?.uid || 'guest-customer',
          customerName: rxCustomerName.trim() || 'Patient',
          customerMobile: rxMobile.trim(),
          fileName: rxFileData.fileName,
          fileType: rxFileData.fileType,
          fileDataUrl: rxFileData.fileDataUrl,
          doctorName: rxDoctorName.trim(),
          notes: rxNotes.trim(),
        }),
      });
      if (!res.ok) throw new Error('Upload failed');
      setRxFileData(null);
      setRxNotes('');
      await fetchBootstrapData();
      setRxUploadStatus(
        'Prescription submitted to Registered Pharmacist Queue (Status: Pending Review). Our pharmacist will verify before dispensing.'
      );
    } catch (err: any) {
      setRxUploadStatus(err.message || 'Failed to upload prescription');
    }
  };

  const handleGoogleSignIn = async () => {
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const token = await cred.user.getIdToken();
      setIdToken(token);
      await fetch('/api/auth/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: cred.user.displayName || regForm.fullName,
          mobile: regForm.mobile,
        }),
      });
      await fetchBootstrapData(token);
      setShowAuthModal(false);
    } catch (err) {
      console.error('Sign-in error:', err);
    }
  };

  const isVerifiedAdmin = useMemo(() => {
    if (verifiedAdminSession) return true;
    const email = (firebaseUser?.email || userProfile?.email || '').trim().toLowerCase();
    return email === 'tanmoydari4@gmail.com' || email === 'admin@mashitalamedizone.in';
  }, [verifiedAdminSession, firebaseUser, userProfile]);

  const handleAdminCredentialLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminLoggingIn(true);
    setAdminLoginError(null);
    try {
      const res = await fetch('/api/auth/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          adminIdOrEmail: adminLoginForm.adminIdOrEmail.trim(),
          password: adminLoginForm.password.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error ||
            'Invalid Admin ID or Password. Only the 2 Authorized Admin IDs can unlock the Admin Panel.'
        );
      }
      setVerifiedAdminSession({
        adminId: data.adminId,
        email: data.email,
        fullName: data.fullName,
      });
      if (data.profile) {
        setUserProfile(data.profile);
      }
      setActiveRole('SUPER_ADMIN');
      setAdminLoginForm({ adminIdOrEmail: '', password: '' });
      await fetchBootstrapData();
    } catch (err: any) {
      setAdminLoginError(err.message || 'Admin authentication failed');
    } finally {
      setAdminLoggingIn(false);
    }
  };

  const handleLockAdminPanel = () => {
    setVerifiedAdminSession(null);
    setActiveRole('CUSTOMER');
    if (activeView === 'ADMIN_ERP' || activeView === 'POS_TERMINAL') {
      setActiveView('HOME');
    }
  };

  const handleRoleSwitch = async (nextRole: UserRole) => {
    if (!isVerifiedAdmin && nextRole !== 'CUSTOMER') {
      setActiveView('ADMIN_ERP');
      return;
    }
    setActiveRole(nextRole);
    await fetch('/api/auth/role', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        role: nextRole,
        uid: firebaseUser?.uid || userProfile?.uid,
        adminIdOrEmail:
          verifiedAdminSession?.email ||
          verifiedAdminSession?.adminId ||
          firebaseUser?.email,
      }),
    });
    if (nextRole === 'BILLING_STAFF') {
      setActiveView('POS_TERMINAL');
    } else if (nextRole === 'DOCTOR') {
      setActiveView('DOCTORS');
    } else if (['SUPER_ADMIN', 'STORE_MANAGER', 'PHARMACIST', 'DELIVERY_STAFF'].includes(nextRole)) {
      setActiveView('ADMIN_ERP');
    }
  };

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* 1. MANDATORY 3-ZONE TOP BAR CONTRACT */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <BrandLogo onClick={() => setActiveView('HOME')} />

        {/* Zone 2: 5 Concise Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => setActiveView('MEDICINES')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'MEDICINES' ? 'text-sky-700 font-semibold underline underline-offset-8' : ''
            }`}
          >
            Medicines
          </button>
          <button
            type="button"
            onClick={() => setActiveView('DOCTORS')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'DOCTORS' ? 'text-sky-700 font-semibold underline underline-offset-8' : ''
            }`}
          >
            Find Doctors
          </button>
          <button
            type="button"
            onClick={() => setActiveView('DELIVERY')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'DELIVERY' ? 'text-sky-700 font-semibold underline underline-offset-8' : ''
            }`}
          >
            Free Delivery
          </button>
          <button
            type="button"
            onClick={() => setActiveView('POS_TERMINAL')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'POS_TERMINAL' ? 'text-sky-700 font-semibold underline underline-offset-8' : ''
            }`}
          >
            POS Billing
          </button>
          <button
            type="button"
            onClick={() => setActiveView('ADMIN_ERP')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeView === 'ADMIN_ERP' ? 'text-sky-700 font-semibold underline underline-offset-8' : ''
            }`}
          >
            Admin Console
          </button>
        </nav>

        {/* Zone 3: 1 Primary Action Button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Cart ({cartSummary.itemCount})</span>
          </button>
        </div>
      </header>

      {/* Secondary Utility & Workspace Sub-Bar (Below <header>) */}
      <div className="bg-slate-900 text-slate-200 px-4 sm:px-8 py-2 text-xs border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          {/* Left: Quick Links & Area Delivery Status */}
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveView('HOME')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Home
            </button>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={() => setActiveView('PRESCRIPTION_UPLOAD')}
              className="text-emerald-400 hover:text-emerald-300 font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              Upload Prescription
            </button>
            <span className="text-slate-600" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={() => setActiveView('MY_ACCOUNT')}
              className="hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              My Account & Orders ({orders.length})
            </button>
            <span className="text-slate-600 hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={() => setActiveView('ABOUT_CONTACT')}
              className="hidden sm:inline hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              About & Contact
            </button>
          </div>

          {/* Right: Strict 2-Admin ID Status, Notifications & Customer Login */}
          <div className="flex items-center gap-3">
            {isVerifiedAdmin ? (
              <div className="flex items-center gap-2">
                <span className="text-emerald-400 font-semibold hidden sm:inline">
                  Admin Unlocked ({verifiedAdminSession?.adminId || 'Super Admin'}):
                </span>
                <select
                  value={activeRole}
                  onChange={(e) => handleRoleSwitch(e.target.value as UserRole)}
                  className="bg-slate-800 text-white border border-emerald-600 rounded px-2 py-1 text-xs font-medium cursor-pointer"
                  aria-label="Switch active role"
                >
                  <option value="SUPER_ADMIN">Super Admin (Full ERP)</option>
                  <option value="PHARMACIST">Registered Pharmacist (Rx Review)</option>
                  <option value="BILLING_STAFF">POS Billing Staff</option>
                  <option value="DOCTOR">Polyclinic Doctor</option>
                  <option value="STORE_MANAGER">Store Manager</option>
                  <option value="DELIVERY_STAFF">Delivery Staff</option>
                  <option value="CUSTOMER">Customer View</option>
                </select>
                <button
                  type="button"
                  onClick={handleLockAdminPanel}
                  className="px-2 py-1 bg-red-600/90 hover:bg-red-600 text-white text-[11px] font-semibold rounded cursor-pointer"
                >
                  Lock Admin
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setActiveView('ADMIN_ERP')}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-amber-300 font-medium rounded text-xs cursor-pointer"
              >
                Admin Login (2 Authorized IDs Only)
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded text-xs flex items-center gap-1.5 cursor-pointer tabular-nums"
            >
              <Bell className="w-3.5 h-3.5 text-sky-400" />
              <span>Alerts ({unreadNotificationCount})</span>
            </button>

            {firebaseUser ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveView('MY_ACCOUNT')}
                  className="text-sky-300 font-medium hover:underline truncate max-w-[140px] cursor-pointer"
                >
                  {firebaseUser.displayName || firebaseUser.email}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    signOut(auth);
                    handleLockAdminPanel();
                  }}
                  className="text-slate-400 hover:text-white cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthModal(true)}
                className="px-2.5 py-1 bg-sky-600 hover:bg-sky-500 text-white font-semibold rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Customer Login
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Notifications Dropdown Drawer */}
      {showNotifications && (
        <div className="bg-white border-b border-slate-200 px-4 sm:px-8 py-4 shadow-md">
          <div className="max-w-7xl mx-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-slate-900">
                Real-Time Pharmacy & Order Notifications ({notifications.length})
              </h3>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    await fetch('/api/notifications/read-all', { method: 'PATCH' });
                    await fetchBootstrapData();
                  }}
                  className="text-xs text-sky-700 font-medium hover:underline cursor-pointer"
                >
                  Mark all as read
                </button>
                <button
                  type="button"
                  onClick={() => setShowNotifications(false)}
                  className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {notifications.slice(0, 6).map((n) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-lg border text-xs ${
                    n.isRead
                      ? 'bg-slate-50 border-slate-200 text-slate-600'
                      : 'bg-sky-50/60 border-sky-200 text-slate-900'
                  }`}
                >
                  <p className="font-semibold">{n.title}</p>
                  <p className="text-slate-600 mt-0.5">{n.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MAIN VIEWPORT ROUTER */}
      <main className="flex-1">
        {loading ? (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 text-center">
            <div className="inline-block w-8 h-8 border-2 border-sky-700 border-t-transparent rounded-full animate-spin mb-3" />
            <p className="text-sm text-slate-600">
              Loading Ma Shitala Medizone Pharmacy & Polyclinic System...
            </p>
          </div>
        ) : (activeView === 'ADMIN_ERP' || activeView === 'POS_TERMINAL') && !isVerifiedAdmin ? (
          /* STRICT 2-ID ADMIN AUTHENTICATION GATE */
          <div className="max-w-md mx-auto px-4 py-12">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-sm space-y-5">
              <div>
                <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 mb-3">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <p className="text-xs font-semibold text-sky-700 uppercase tracking-wider">
                  Restricted Super Admin & ERP Gate
                </p>
                <h1 className="text-xl font-bold text-slate-900 mt-1">
                  Authorized Admin Login Required
                </h1>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Normal customer accounts cannot open the Admin Console or POS Billing. Only the{' '}
                  <span className="font-semibold text-slate-900">2 Authorized Super Admin IDs</span>{' '}
                  can unlock full management access.
                </p>
              </div>

              {firebaseUser && !isVerifiedAdmin && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  Signed in as <span className="font-semibold">{firebaseUser.email}</span> (Customer
                  Account). This email is not one of the 2 Super Admin IDs. Please enter one of the
                  2 Authorized Admin IDs below.
                </div>
              )}

              {adminLoginError && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
                  {adminLoginError}
                </div>
              )}

              <form onSubmit={handleAdminCredentialLogin} className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Authorized Admin ID or Email (Only 2 IDs Allowed)
                  </label>
                  <input
                    type="text"
                    required
                    value={adminLoginForm.adminIdOrEmail}
                    onChange={(e) =>
                      setAdminLoginForm({ ...adminLoginForm, adminIdOrEmail: e.target.value })
                    }
                    placeholder="MSM-ADMIN-01 or tanmoydari4@gmail.com"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Admin Security Password
                  </label>
                  <input
                    type="password"
                    required
                    value={adminLoginForm.password}
                    onChange={(e) =>
                      setAdminLoginForm({ ...adminLoginForm, password: e.target.value })
                    }
                    placeholder="Enter Admin Password"
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg font-mono"
                  />
                </div>

                <button
                  type="submit"
                  disabled={adminLoggingIn}
                  className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors cursor-pointer"
                >
                  {adminLoggingIn ? 'Verifying Authorized Admin ID...' : 'Unlock Full Admin Panel'}
                </button>
              </form>

              {/* Authorized 2 IDs Reference Box for the Owner */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                <p className="font-semibold text-slate-800">
                  Configured 2 Authorized Super Admin IDs:
                </p>
                <div className="space-y-2 font-mono text-[11px]">
                  <div className="p-2.5 bg-white rounded-lg border border-slate-200 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900">
                        1. ID: MSM-ADMIN-01 (tanmoydari4@gmail.com)
                      </div>
                      <div className="text-slate-500">Pass: Admin@711405</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setAdminLoginForm({
                          adminIdOrEmail: 'tanmoydari4@gmail.com',
                          password: 'Admin@711405',
                        })
                      }
                      className="px-2.5 py-1 bg-sky-50 text-sky-700 font-sans font-semibold rounded border border-sky-200 hover:bg-sky-100 cursor-pointer shrink-0"
                    >
                      Use ID #1
                    </button>
                  </div>

                  <div className="p-2.5 bg-white rounded-lg border border-slate-200 flex items-center justify-between gap-2">
                    <div>
                      <div className="font-bold text-slate-900">
                        2. ID: MSM-ADMIN-02 (admin@mashitalamedizone.in)
                      </div>
                      <div className="text-slate-500">Pass: Shitala@2026</div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setAdminLoginForm({
                          adminIdOrEmail: 'admin@mashitalamedizone.in',
                          password: 'Shitala@2026',
                        })
                      }
                      className="px-2.5 py-1 bg-sky-50 text-sky-700 font-sans font-semibold rounded border border-sky-200 hover:bg-sky-100 cursor-pointer shrink-0"
                    >
                      Use ID #2
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : activeView === 'POS_TERMINAL' ? (
          <PosTerminalView
            products={products}
            posSales={posSales}
            settings={settings}
            onSaleCompleted={() => fetchBootstrapData()}
            onOpenInvoice={(inv) => setActiveInvoice(inv)}
          />
        ) : activeView === 'DOCTORS' ? (
          <DoctorPortalView
            doctors={doctors}
            appointments={appointments}
            currentUserUid={firebaseUser?.uid || userProfile?.uid || 'guest-patient'}
            currentUserName={
              firebaseUser?.displayName || userProfile?.fullName || checkoutName
            }
            currentUserRole={isVerifiedAdmin ? activeRole : 'CUSTOMER'}
            onRefresh={() => fetchBootstrapData()}
          />
        ) : activeView === 'ADMIN_ERP' ? (
          <AdminDashboardView
            categories={categories}
            products={products}
            batches={batches}
            movements={movements}
            suppliers={suppliers}
            purchases={purchases}
            deliveryAreas={deliveryAreas}
            deliveryStaff={deliveryStaff}
            doctors={doctors}
            appointments={appointments}
            coupons={coupons}
            orders={orders}
            prescriptions={prescriptions}
            posSales={posSales}
            staff={staffList}
            settings={settings}
            currentUserRole={activeRole}
            onRefresh={() => fetchBootstrapData()}
            onOpenPosTerminal={() => setActiveView('POS_TERMINAL')}
            onOpenInvoice={(inv) => setActiveInvoice(inv)}
          />
        ) : activeView === 'DELIVERY' ? (
          /* DEDICATED AREA-WISE FREE HOME DELIVERY VIEW */
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
              <p className="text-xs font-medium text-emerald-700">
                Area-Based Express Medicine Delivery · Domjur & Howrah Belt
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                PIN Code & Area-Wise Free Home Delivery Checker
              </h1>
              <p className="text-sm text-slate-600 mt-1 max-w-2xl">
                Verify instant medicine delivery availability, estimated arrival time, and zero-fee
                eligibility across our 11 local service areas.
              </p>

              <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-5 rounded-xl border border-slate-200">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Enter PIN Code
                  </label>
                  <input
                    type="text"
                    value={pincodeInput}
                    onChange={(e) => setPincodeInput(e.target.value)}
                    placeholder="e.g. 711405"
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Select Delivery Area
                  </label>
                  <select
                    value={selectedAreaName}
                    onChange={(e) => {
                      const areaObj = deliveryAreas.find((a) => a.areaName === e.target.value);
                      setSelectedAreaName(e.target.value);
                      if (areaObj) setPincodeInput(areaObj.pincode);
                    }}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg"
                  >
                    {deliveryAreas.map((a) => (
                      <option key={a.id} value={a.areaName}>
                        {a.areaName} (PIN: {a.pincode})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col justify-center">
                  {deliveryCheck && (
                    <div
                      className={`p-3.5 rounded-lg border text-xs font-medium ${
                        deliveryCheck.isFreeDelivery
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : deliveryCheck.serviceable
                          ? 'bg-sky-50 border-sky-200 text-sky-900'
                          : 'bg-red-50 border-red-200 text-red-800'
                      }`}
                    >
                      <p className="font-bold">{deliveryCheck.message}</p>
                      <p className="mt-0.5 text-slate-600">
                        Estimated Delivery Time: {deliveryCheck.estimatedTime}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* All 11 Areas Table */}
              <div className="mt-8">
                <h2 className="text-base font-bold text-slate-900 mb-3">
                  Complete Local Delivery Coverage Directory ({deliveryAreas.length} Areas)
                </h2>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs tabular-nums">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-3 px-4 font-semibold">Locality / Area Name</th>
                        <th className="py-3 px-4 font-semibold">PIN Code</th>
                        <th className="py-3 px-4 font-semibold">Delivery Eligibility</th>
                        <th className="py-3 px-4 font-semibold text-right">Standard Charge</th>
                        <th className="py-3 px-4 font-semibold">Estimated Arrival</th>
                        <th className="py-3 px-4 font-semibold text-right">Select Area</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {deliveryAreas.map((area) => (
                        <tr key={area.id} className="hover:bg-slate-50/80">
                          <td className="py-3 px-4 font-bold text-slate-900">{area.areaName}</td>
                          <td className="py-3 px-4 font-mono text-slate-600">{area.pincode}</td>
                          <td className="py-3 px-4">
                            {area.alwaysFreeDelivery ? (
                              <span className="text-emerald-700 font-semibold">
                                Always Free Home Delivery
                              </span>
                            ) : (
                              <span className="text-sky-700 font-medium">
                                Free on Orders Above ₹{area.minOrderForFreeDelivery}
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right font-semibold">
                            {area.alwaysFreeDelivery ? '₹0.00 (FREE)' : `₹${area.deliveryCharge}`}
                          </td>
                          <td className="py-3 px-4 text-slate-600">{area.estimatedTime}</td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedAreaName(area.areaName);
                                setPincodeInput(area.pincode);
                                setActiveView('MEDICINES');
                              }}
                              className="px-3 py-1.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg cursor-pointer"
                            >
                              Shop for {area.areaName}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        ) : activeView === 'PRESCRIPTION_UPLOAD' ? (
          /* DEDICATED PRESCRIPTION UPLOAD & COMPLIANCE PAGE */
          <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
              <div>
                <p className="text-xs font-medium text-sky-700">
                  Registered Pharmacist Supervision · {settings?.registeredPharmacist}
                </p>
                <h1 className="text-2xl font-bold text-slate-900 mt-1">
                  Upload Doctor Prescription for Medicine Ordering
                </h1>
                <p className="text-sm text-slate-600 mt-1">
                  Accepted formats: JPG, JPEG, PNG, or PDF. Every prescription is manually verified
                  by our qualified Registered Pharmacist before Schedule H/H1 medicines are
                  dispensed.
                </p>
              </div>

              {rxUploadStatus && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-900">
                  {rxUploadStatus}
                </div>
              )}

              <form onSubmit={handleStandalonePrescriptionSubmit} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Patient / Customer Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={rxCustomerName}
                      onChange={(e) => setRxCustomerName(e.target.value)}
                      placeholder="Enter full name"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Mobile Number (For Pharmacist Callback)
                    </label>
                    <input
                      type="text"
                      required
                      value={rxMobile}
                      onChange={(e) => setRxMobile(e.target.value)}
                      placeholder="+91 98304..."
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Prescribing Doctor Name (Optional)
                    </label>
                    <input
                      type="text"
                      value={rxDoctorName}
                      onChange={(e) => setRxDoctorName(e.target.value)}
                      placeholder="e.g., Dr. Subrata Mukhopadhyay"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Select Prescription Document (JPG, JPEG, PNG, PDF)
                    </label>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.pdf"
                      onChange={(e) => handleFileUpload(e, 'STANDALONE')}
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Medicine Quantity / Delivery Instructions
                  </label>
                  <textarea
                    rows={3}
                    value={rxNotes}
                    onChange={(e) => setRxNotes(e.target.value)}
                    placeholder="Specify required strips, dosage duration, or delivery area (e.g., Domjur / Baruipara)..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-lg"
                  />
                </div>

                <button
                  type="submit"
                  className="px-6 py-3 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors cursor-pointer"
                >
                  Submit Prescription for Pharmacist Verification
                </button>
              </form>
            </div>
          </div>
        ) : activeView === 'MY_ACCOUNT' ? (
          /* CUSTOMER ACCOUNT DASHBOARD */
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-sky-700">Customer Healthcare Account</p>
                <h1 className="text-2xl font-bold text-slate-900 mt-0.5">
                  {firebaseUser?.displayName || userProfile?.fullName || 'Patient Dashboard'}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Track online medicine orders, download GST invoices, manage doctor appointments,
                  and check prescription approval status.
                </p>
              </div>
              {!firebaseUser && (
                <button
                  type="button"
                  onClick={() => setShowAuthModal(true)}
                  className="px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg cursor-pointer self-start"
                >
                  Sign In with Google / Register
                </button>
              )}
            </div>

            {/* Order History & Tracking */}
            <div className="bg-white border border-slate-200 rounded-xl p-6">
              <h2 className="text-base font-bold text-slate-900 mb-4">
                My Medicine Orders & Live Delivery Tracking ({orders.length})
              </h2>
              <div className="space-y-4">
                {orders.map((ord) => (
                  <div
                    key={ord.id}
                    className="border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs tabular-nums"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-slate-900">
                          {ord.orderNumber}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="font-semibold text-sky-700">
                          Status: {ord.orderStatus}
                        </span>
                      </div>
                      <p className="text-slate-600">
                        Delivery Area: <span className="font-medium">{ord.deliveryArea}</span> (
                        {ord.pincode}) · Slot: {ord.deliverySlot}
                      </p>
                      <p className="text-slate-500">
                        Items:{' '}
                        {(ord.items || [])
                          .map((i) => `${i.productName} × ${i.quantity}`)
                          .join(', ')}
                      </p>
                      {ord.assignedDeliveryStaff && (
                        <p className="text-emerald-700 font-medium">
                          Assigned Delivery Partner: {ord.assignedDeliveryStaff}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-4 self-end md:self-center">
                      <div className="text-right">
                        <span className="text-slate-500 block">Total Amount</span>
                        <span className="text-base font-bold text-slate-900">
                          ₹{ord.totalAmount}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setActiveInvoice({
                            invoiceNumber: `MSM-INV-${ord.id + 1000}`,
                            invoiceType: 'ONLINE',
                            date: new Date(ord.createdAt).toLocaleString('en-IN'),
                            customerName: ord.customerName,
                            customerMobile: ord.customerMobile,
                            customerAddress: `${ord.deliveryAddress}, ${ord.deliveryArea} - ${ord.pincode}`,
                            paymentMethod: ord.paymentMethod,
                            subtotal: Number(ord.subtotal) - Number(ord.taxAmount),
                            discountAmount: Number(ord.discountAmount),
                            deliveryCharge: Number(ord.deliveryCharge),
                            gstAmount: Number(ord.taxAmount),
                            totalAmount: Number(ord.totalAmount),
                            items: (ord.items || []).map((i) => ({
                              name: i.productName,
                              batchNumber: i.batchNumber,
                              quantity: i.quantity,
                              unitPrice: Number(i.unitPrice),
                              gstPercent: i.gstPercent,
                              total: Number(i.totalPrice),
                            })),
                          })
                        }
                        className="px-3.5 py-2 text-xs font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg flex items-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" /> GST Invoice
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Appointments & Prescriptions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <h2 className="text-base font-bold text-slate-900 mb-3">
                  My Doctor Appointments ({appointments.length})
                </h2>
                <div className="divide-y divide-slate-200 text-xs tabular-nums">
                  {appointments.map((apt) => (
                    <div key={apt.id} className="py-3 flex items-center justify-between">
                      <div>
                        <p className="font-mono font-bold text-slate-900">
                          {apt.appointmentNumber} · {apt.doctorName}
                        </p>
                        <p className="text-slate-600">
                          {apt.appointmentDate} at {apt.timeSlot} ({apt.patientName})
                        </p>
                      </div>
                      <span className="font-semibold text-sky-700">{apt.status}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <h2 className="text-base font-bold text-slate-900 mb-3">
                  My Uploaded Prescriptions ({prescriptions.length})
                </h2>
                <div className="divide-y divide-slate-200 text-xs">
                  {prescriptions.map((rx) => (
                    <div key={rx.id} className="py-3 flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-slate-900">{rx.fileName}</p>
                        <p className="text-slate-500">
                          {rx.verifiedByPharmacist || 'Awaiting Pharmacist Review'}
                        </p>
                      </div>
                      <span
                        className={`font-semibold ${
                          rx.status === 'Approved'
                            ? 'text-emerald-700'
                            : rx.status === 'Rejected'
                            ? 'text-red-600'
                            : 'text-amber-700'
                        }`}
                      >
                        {rx.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : activeView === 'ABOUT_CONTACT' ? (
          /* ABOUT US & CONTACT US VIEW */
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-8">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
              <p className="text-xs font-medium text-sky-700">
                Licensed Retail & Wholesale Pharmacy + Polyclinic
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
                About Ma Shitala Medizone — Your Trusted Healthcare Partner
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Located at Domjur - Baruipara Main Road near Sasthitala Bazar, Howrah (PIN 711405),
                Ma Shitala Medizone combines a 100% genuine licensed retail pharmacy, an in-house
                specialist doctor polyclinic, and express area-based home delivery across Domjur,
                Baruipara, Fokordokan, Bazar Area, Sasthitala, Jaychinditala, Makardah, Bhanderdah,
                Jhapardah, 57 Bus Stand, and Bagh Para.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 text-xs tabular-nums">
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="font-bold text-slate-900">Store Address</p>
                  <p className="text-slate-600 mt-1">{settings?.address}</p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="font-bold text-slate-900">Statutory Licences</p>
                  <p className="text-slate-600 mt-1">
                    DL: {settings?.drugLicenseNo1} / {settings?.drugLicenseNo2}
                    <br />
                    GSTIN: {settings?.gstin}
                  </p>
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                  <p className="font-bold text-slate-900">Helpline & Pharmacist</p>
                  <p className="text-slate-600 mt-1">
                    Phone: {settings?.phone}
                    <br />
                    {settings?.registeredPharmacist}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* HOMEPAGE & MEDICINES CATALOGUE VIEW */
          <div className="space-y-12 pb-12">
            {/* SECTION 1: STOREFRONT HERO SPLIT (Only on HOME view) */}
            {activeView === 'HOME' && (
              <section className="bg-white border-b border-slate-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 lg:py-12">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                    {/* Left 7 Cols: Headline, Search, PIN Code Checker & Primary CTAs */}
                    <div className="lg:col-span-7 flex flex-col justify-between space-y-6">
                      <div className="space-y-3">
                        <div className="text-xs text-sky-800 font-medium">
                          <span>Licensed Pharmacy & Polyclinic</span>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span>DL: {settings?.drugLicenseNo1 || 'WB/HWR/20B/14892'}</span>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span>Domjur, Howrah - 711405</span>
                        </div>

                        <h1
                          className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold text-slate-900 tracking-tight leading-[1.15]"
                          style={{ textWrap: 'balance' }}
                        >
                          Genuine Medicines, Specialist Doctors & Free Local Home Delivery.
                        </h1>

                        <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
                          Order verified prescription and OTC medicines with batch & expiry
                          traceability, book in-clinic doctor consultations, and enjoy rapid
                          delivery across Domjur, Baruipara, Sasthitala, and Makardah.
                        </p>
                      </div>

                      {/* Integrated Search + PIN Code Delivery Verifier Box */}
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                        {/* Search Bar */}
                        <div className="relative">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search medicines by brand (Dolo, Pan-D, Telma, Shelcal) or generic salt..."
                            className="w-full pl-10 pr-28 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-sky-600"
                          />
                          <button
                            type="button"
                            onClick={() => setActiveView('MEDICINES')}
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 px-3.5 py-1.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-md cursor-pointer"
                          >
                            Search
                          </button>
                        </div>

                        {/* Live PIN Code & Area Selector */}
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center pt-1">
                          <div className="sm:col-span-3 relative">
                            <MapPin className="w-3.5 h-3.5 text-sky-700 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={pincodeInput}
                              onChange={(e) => setPincodeInput(e.target.value)}
                              placeholder="PIN Code"
                              aria-label="Delivery PIN Code"
                              className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-mono font-semibold text-slate-900"
                            />
                          </div>
                          <div className="sm:col-span-4">
                            <select
                              value={selectedAreaName}
                              onChange={(e) => {
                                const found = deliveryAreas.find(
                                  (a) => a.areaName === e.target.value
                                );
                                setSelectedAreaName(e.target.value);
                                if (found) setPincodeInput(found.pincode);
                              }}
                              aria-label="Select Delivery Area"
                              className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg font-medium text-slate-800"
                            >
                              {deliveryAreas.map((area) => (
                                <option key={area.id} value={area.areaName}>
                                  Area: {area.areaName} ({area.pincode})
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="sm:col-span-5 text-xs">
                            {deliveryCheck && (
                              <p
                                className={`font-semibold truncate ${
                                  deliveryCheck.isFreeDelivery
                                    ? 'text-emerald-700'
                                    : deliveryCheck.serviceable
                                    ? 'text-sky-700'
                                    : 'text-red-600'
                                }`}
                                title={deliveryCheck.message}
                              >
                                {deliveryCheck.message}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Action Row */}
                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setActiveView('PRESCRIPTION_UPLOAD')}
                          className="px-4 py-2.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Upload className="w-4 h-4" />
                          Upload Prescription
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveView('DOCTORS')}
                          className="px-4 py-2.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-lg flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Stethoscope className="w-4 h-4 text-sky-700" />
                          Book Doctor Appointment
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveView('POS_TERMINAL')}
                          className="px-4 py-2.5 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                          Store POS Counter
                        </button>
                      </div>
                    </div>

                    {/* Right 5 Cols: Clinical Pharmacy Hero Showcase */}
                    <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-slate-200 min-h-[280px]">
                      <SafeImage
                        src={HERO_IMAGE}
                        alt="Ma Shitala Medizone Pharmacy & Consultation Desk"
                        className="w-full h-full lg:h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/35 to-transparent flex flex-col justify-end p-6 text-white">
                        <p className="text-xs text-emerald-300 font-medium">
                          100% Batch-Verified Inventory · Cold-Chain Maintained
                        </p>
                        <p className="text-base font-bold mt-0.5">
                          Ma Shitala Medizone — Domjur, Howrah
                        </p>
                        <p className="text-xs text-slate-200 mt-1">
                          Coupon <span className="font-mono font-bold text-white">MEDIZONE15</span>{' '}
                          for Flat 15% OFF on orders above ₹499
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* SECTION 2: SHOP BY 12 MEDICINE CATEGORIES + CATALOGUE */}
            <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-6 space-y-6">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-sky-700">
                    12 Dynamic Healthcare Categories · Live Batch & Stock Tracking
                  </p>
                  <h2 className="text-2xl font-bold text-slate-900 mt-0.5">
                    Browse Medicines & Healthcare Products
                  </h2>
                </div>

                {/* Filters & Sorting */}
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <div className="flex items-center gap-2 bg-white border border-slate-200 rounded-lg px-3 py-1.5">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
                    <span className="text-slate-600">Max Price: ₹{maxPriceFilter}</span>
                    <input
                      type="range"
                      min="50"
                      max="2500"
                      step="50"
                      value={maxPriceFilter}
                      onChange={(e) => setMaxPriceFilter(Number(e.target.value))}
                      className="w-24 accent-sky-700"
                    />
                  </div>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="px-3 py-2 bg-white border border-slate-200 rounded-lg font-medium text-slate-700"
                  >
                    <option value="FEATURED">Sort: Best Selling & Featured</option>
                    <option value="PRICE_LOW">Price: Low to High</option>
                    <option value="PRICE_HIGH">Price: High to Low</option>
                    <option value="DISCOUNT">Highest Discount %</option>
                  </select>
                </div>
              </div>

              {/* Interactive Category Filter Buttons */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('ALL')}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedCategory === 'ALL'
                      ? 'bg-sky-700 text-white border-sky-700'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  All Categories ({products.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.name)}
                    className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCategory.toLowerCase() === cat.name.toLowerCase()
                        ? 'bg-sky-700 text-white border-sky-700'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              {/* 3-Column Product Grid (Following 1_ecommerce_retail.md rules) */}
              {filteredProducts.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
                  <p className="text-sm font-semibold text-slate-800">
                    No medicines matched your current filter criteria.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('ALL');
                      setSearchQuery('');
                      setMaxPriceFilter(2500);
                    }}
                    className="mt-3 px-4 py-2 text-xs font-semibold text-white bg-sky-700 rounded-lg cursor-pointer"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredProducts.map((product) => {
                    const inCart = cart.find((c) => c.product.id === product.id);
                    const isWishlisted = wishlistIds.includes(product.id);
                    return (
                      <div
                        key={product.id}
                        className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-md"
                      >
                        <div>
                          {/* Neutral Product Backdrop */}
                          <div
                            onClick={() => setSelectedProductModal(product)}
                            className="relative h-48 bg-slate-100 border-b border-slate-100 cursor-pointer overflow-hidden"
                          >
                            <SafeImage
                              src={product.imageUrl}
                              alt={product.name}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setWishlistIds((prev) =>
                                  prev.includes(product.id)
                                    ? prev.filter((id) => id !== product.id)
                                    : [...prev, product.id]
                                );
                              }}
                              aria-label="Toggle wishlist"
                              className="absolute top-3 right-3 p-2 rounded-full bg-white/90 text-slate-600 hover:text-red-600 cursor-pointer"
                            >
                              <Heart
                                className={`w-4 h-4 ${
                                  isWishlisted ? 'fill-red-500 text-red-500' : ''
                                }`}
                              />
                            </button>
                          </div>

                          {/* Card Body — Zero-Pill Clean Typography */}
                          <div className="p-5">
                            <div className="text-xs text-slate-500 flex items-center flex-wrap gap-1.5">
                              <span className="uppercase tracking-wider font-medium text-sky-800">
                                {product.categoryName}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>
                                {product.prescriptionRequired ? 'Rx Required' : 'OTC Medicine'}
                              </span>
                            </div>

                            <h3
                              onClick={() => setSelectedProductModal(product)}
                              className="text-base font-semibold text-slate-900 mt-1 cursor-pointer hover:text-sky-700"
                            >
                              {product.name}
                            </h3>

                            <p className="text-xs text-slate-600 mt-1 line-clamp-1">
                              Composition: {product.genericName}
                            </p>

                            <div className="mt-2 text-xs text-slate-500 tabular-nums">
                              <span>Mfr: {product.manufacturer}</span>
                              <span className="mx-1.5" aria-hidden="true">
                                ·
                              </span>
                              <span>Batch: {product.batchNumber}</span>
                              <span className="mx-1.5" aria-hidden="true">
                                ·
                              </span>
                              <span>Exp: {product.expiryDate.slice(0, 7)}</span>
                            </div>
                          </div>
                        </div>

                        {/* Card Footer — Price & Add to Cart */}
                        <div className="px-5 pb-5 pt-3 border-t border-slate-100 flex items-center justify-between gap-4">
                          <div className="tabular-nums">
                            <div className="flex items-baseline gap-2">
                              <span className="text-base font-bold text-slate-900">
                                ₹{product.sellingPrice}
                              </span>
                              <span className="text-xs text-slate-400 line-through">
                                ₹{product.mrp}
                              </span>
                              {product.discountPercent > 0 && (
                                <span className="text-xs font-semibold text-emerald-700">
                                  {product.discountPercent}% OFF
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] text-slate-500 block">
                              Stock: {product.availableStock} units · GST {product.gstPercent}%
                            </span>
                          </div>

                          {inCart ? (
                            <div className="flex items-center gap-2 bg-slate-100 rounded-lg p-1 tabular-nums">
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(product.id, -1)}
                                className="p-1.5 bg-white rounded text-slate-700 hover:bg-slate-50 cursor-pointer"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <span className="text-xs font-bold px-2">{inCart.quantity}</span>
                              <button
                                type="button"
                                onClick={() => updateCartQuantity(product.id, 1)}
                                className="p-1.5 bg-white rounded text-slate-700 hover:bg-slate-50 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => addToCart(product, 1)}
                              disabled={product.availableStock <= 0}
                              className="px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {product.availableStock > 0 ? 'Add to Cart' : 'Out of Stock'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* SECTION 3: POLYCLINIC DOCTORS & AREA-WISE HOME DELIVERY PROOF (On HOME view) */}
            {activeView === 'HOME' && (
              <section className="max-w-7xl mx-auto px-4 sm:px-8 space-y-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Polyclinic Consultation Callout */}
                  <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-medium text-sky-700">
                        In-Clinic & Online Specialist Consultations
                      </p>
                      <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                        Consult Experienced Doctors at Ma Shitala Medizone Polyclinic
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1">
                        Book confirmed time slots with General Physicians, Pediatricians,
                        Cardiologists, and Dermatologists. Double-booking protection guarantees
                        your appointment slot.
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
                        {doctors.slice(0, 2).map((doc) => (
                          <div
                            key={doc.id}
                            className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-3.5"
                          >
                            <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 border border-slate-200">
                              <SafeImage
                                src={doc.photoUrl}
                                alt={doc.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {doc.name}
                              </p>
                              <p className="text-[11px] text-sky-700 truncate">
                                {doc.specialization}
                              </p>
                              <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                                Fee: ₹{doc.consultationFee} · {doc.availableDays}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs text-slate-500">
                        Instant Unique Appointment ID upon booking
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveView('DOCTORS')}
                        className="px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>View All {doctors.length} Doctors</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Area-Based Free Home Delivery & Testimonials */}
                  <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
                    <div>
                      <p className="text-xs font-medium text-emerald-700">
                        Zero-Fee Local Delivery Network
                      </p>
                      <h2 className="text-xl font-bold text-slate-900 mt-1">
                        Free Home Delivery Across Domjur & 11 Localities
                      </h2>
                      <p className="text-xs text-slate-600 mt-1">
                        Served directly from our Domjur Main Road store by dedicated pharmacy
                        delivery riders:
                      </p>

                      <div className="mt-4 text-xs text-slate-700 leading-relaxed">
                        {deliveryAreas.map((a, i) => (
                          <span key={a.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedAreaName(a.areaName);
                                setPincodeInput(a.pincode);
                              }}
                              className="hover:text-sky-700 font-medium cursor-pointer"
                            >
                              {a.areaName}
                            </button>
                            {i < deliveryAreas.length - 1 ? ' · ' : ''}
                          </span>
                        ))}
                      </div>

                      <div className="mt-5 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                        <p className="text-slate-700 italic">
                          &ldquo;Ordered my father&apos;s Telma 40 and Shelcal tablets with
                          prescription upload at 4:15 PM; verified by R.P. Subhajit Mondal and
                          delivered free to Sasthitala within 35 minutes.&rdquo;
                        </p>
                        <p className="font-semibold text-slate-900">
                          — Sourav Samanta, Sasthitala, Domjur (Howrah - 711405)
                        </p>
                      </div>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                      <span className="text-xs text-slate-500">
                        30 - 60 mins express local dispatch
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveView('DELIVERY')}
                        className="px-4 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg cursor-pointer"
                      >
                        Check PIN Code Rules
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}
          </div>
        )}
      </main>

      {/* PRODUCT DETAIL CONTIGUOUS PURCHASE MODAL */}
      {selectedProductModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 shadow-xl my-8">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs font-medium text-sky-700">
                  {selectedProductModal.categoryName} · HSN: {selectedProductModal.hsnCode} ·
                  Barcode: {selectedProductModal.barcode}
                </p>
                <h3 className="text-xl font-bold text-slate-900 mt-0.5">
                  {selectedProductModal.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProductModal(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-5">
              <div className="h-56 rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                <SafeImage
                  src={selectedProductModal.imageUrl}
                  alt={selectedProductModal.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex flex-col justify-between text-xs space-y-3">
                <div className="space-y-2">
                  <p className="text-slate-700">
                    <span className="font-semibold">Generic Salt:</span>{' '}
                    {selectedProductModal.genericName}
                  </p>
                  <p className="text-slate-700">
                    <span className="font-semibold">Manufacturer:</span>{' '}
                    {selectedProductModal.manufacturer}
                  </p>
                  <p className="text-slate-700 tabular-nums">
                    <span className="font-semibold">Batch & Expiry:</span>{' '}
                    {selectedProductModal.batchNumber} · Exp: {selectedProductModal.expiryDate}
                  </p>
                  <p className="text-slate-700">
                    <span className="font-semibold">Dispensing Rule:</span>{' '}
                    {selectedProductModal.prescriptionRequired
                      ? 'Schedule H — Valid Doctor Prescription Required'
                      : 'Over-the-Counter (OTC)'}
                  </p>
                  <p className="text-slate-600 leading-relaxed pt-1">
                    {selectedProductModal.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                  <div className="tabular-nums">
                    <span className="text-xl font-bold text-slate-900">
                      ₹{selectedProductModal.sellingPrice}
                    </span>
                    <span className="text-xs text-slate-400 line-through ml-2">
                      MRP ₹{selectedProductModal.mrp}
                    </span>
                    <span className="block text-[11px] text-emerald-700 font-medium">
                      Inclusive of {selectedProductModal.gstPercent}% GST ·{' '}
                      {selectedProductModal.availableStock} in stock
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      addToCart(selectedProductModal, 1);
                      setSelectedProductModal(null);
                      setIsCartOpen(true);
                    }}
                    className="px-4 py-2.5 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg cursor-pointer"
                  >
                    Add & Proceed to Cart
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SHOPPING CART & CHECKOUT DRAWER MODAL */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex justify-end">
          <div className="bg-white w-full max-w-lg h-full flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-sky-700" />
                <h2 className="text-base font-bold text-slate-900">
                  Medicine Cart & Secure Checkout ({cartSummary.itemCount})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-800 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {checkoutFeedback && (
                <div
                  className={`p-4 rounded-xl border text-xs ${
                    checkoutFeedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-red-50 border-red-200 text-red-800'
                  }`}
                >
                  <p className="font-semibold">{checkoutFeedback.text}</p>
                </div>
              )}

              {cart.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-sm font-medium text-slate-600">Your medicine cart is empty.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCartOpen(false);
                      setActiveView('MEDICINES');
                    }}
                    className="px-4 py-2 text-xs font-semibold text-white bg-sky-700 rounded-lg cursor-pointer"
                  >
                    Browse Medicines
                  </button>
                </div>
              ) : (
                <>
                  {/* Itemized Cart List */}
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
                    {cart.map((item) => (
                      <div
                        key={item.product.id}
                        className="p-3.5 flex items-center justify-between gap-3 text-xs tabular-nums"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-slate-900 truncate">
                            {item.product.name}
                          </p>
                          <p className="text-slate-500">
                            ₹{item.product.sellingPrice} × {item.quantity} · Batch:{' '}
                            {item.product.batchNumber}
                            {item.product.prescriptionRequired ? ' · Rx Required' : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.product.id, -1)}
                            className="p-1 border border-slate-200 rounded hover:bg-slate-100 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-6 text-center font-bold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.product.id, 1)}
                            className="p-1 border border-slate-200 rounded hover:bg-slate-100 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.product.id, -item.quantity)}
                            className="p-1 text-red-600 hover:bg-red-50 rounded ml-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="font-bold text-slate-900 w-16 text-right shrink-0">
                          ₹{(Number(item.product.sellingPrice) * item.quantity).toFixed(2)}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Coupon Box */}
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="Enter Coupon (MEDIZONE15 / FIRSTCARE50)"
                      className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg font-mono uppercase"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="px-4 py-2 text-xs font-semibold text-sky-800 bg-sky-50 border border-sky-200 rounded-lg hover:bg-sky-100 cursor-pointer"
                    >
                      Apply Coupon
                    </button>
                  </div>

                  {/* Checkout Form */}
                  <form onSubmit={handleCheckoutSubmit} className="space-y-3 text-xs">
                    <h3 className="font-bold text-slate-900 text-sm pt-2 border-t border-slate-200">
                      Delivery & Prescription Details
                    </h3>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          Customer Name
                        </label>
                        <input
                          type="text"
                          required
                          value={checkoutName}
                          onChange={(e) => setCheckoutName(e.target.value)}
                          placeholder="Full Name"
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          Mobile Number
                        </label>
                        <input
                          type="text"
                          required
                          value={checkoutMobile}
                          onChange={(e) => setCheckoutMobile(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">PIN Code</label>
                        <input
                          type="text"
                          required
                          value={pincodeInput}
                          onChange={(e) => setPincodeInput(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg font-mono tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          Delivery Area
                        </label>
                        <select
                          value={selectedAreaName}
                          onChange={(e) => {
                            const a = deliveryAreas.find((x) => x.areaName === e.target.value);
                            setSelectedAreaName(e.target.value);
                            if (a) setPincodeInput(a.pincode);
                          }}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                        >
                          {deliveryAreas.map((a) => (
                            <option key={a.id} value={a.areaName}>
                              {a.areaName} ({a.pincode})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Full House / Street Address
                      </label>
                      <input
                        type="text"
                        required
                        value={checkoutAddress}
                        onChange={(e) => setCheckoutAddress(e.target.value)}
                        className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                      />
                    </div>

                    {/* Prescription Upload Input (Required if cart has Schedule H drugs) */}
                    <div
                      className={`p-3.5 rounded-xl border ${
                        cartSummary.requiresRx
                          ? 'bg-amber-50/70 border-amber-300'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <label className="block font-semibold text-slate-800 mb-1">
                        {cartSummary.requiresRx
                          ? 'Mandatory Doctor Prescription Upload (Rx Medicines in Cart)'
                          : 'Optional Prescription Upload (JPG, PNG, PDF)'}
                      </label>
                      <input
                        type="file"
                        accept=".jpg,.jpeg,.png,.pdf"
                        onChange={(e) => handleFileUpload(e, 'CHECKOUT')}
                        className="w-full text-xs"
                      />
                      {checkoutRxFile && (
                        <p className="text-emerald-700 font-medium mt-1">
                          Attached: {checkoutRxFile.fileName}
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          Delivery Time Slot
                        </label>
                        <select
                          value={checkoutSlot}
                          onChange={(e) => setCheckoutSlot(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                        >
                          <option value="Express (Within 45 - 60 mins)">
                            Express (45 - 60 mins)
                          </option>
                          <option value="Morning (9:00 AM - 12:00 PM)">
                            Morning (9:00 AM - 12:00 PM)
                          </option>
                          <option value="Evening (4:00 PM - 8:00 PM)">
                            Evening (4:00 PM - 8:00 PM)
                          </option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          Payment Method
                        </label>
                        <select
                          value={checkoutPaymentMethod}
                          onChange={(e) => setCheckoutPaymentMethod(e.target.value as any)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                        >
                          <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
                          <option value="COD">Cash on Delivery (COD)</option>
                          <option value="CARD">Debit / Credit Card</option>
                          <option value="NET_BANKING">Net Banking</option>
                          <option value="RAZORPAY">Razorpay Secure Checkout</option>
                        </select>
                      </div>
                    </div>

                    {/* Order Totals Summary */}
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-1.5 tabular-nums">
                      <div className="flex justify-between text-slate-600">
                        <span>Items Subtotal (Incl. GST):</span>
                        <span>₹{cartSummary.subtotal.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between text-slate-500">
                        <span>Included GST Breakdown:</span>
                        <span>₹{cartSummary.taxTotal.toFixed(2)}</span>
                      </div>
                      {cartSummary.couponDiscount > 0 && (
                        <div className="flex justify-between text-emerald-700 font-medium">
                          <span>Coupon Discount ({appliedCoupon?.code}):</span>
                          <span>-₹{cartSummary.couponDiscount.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-slate-600">
                        <span>Area Delivery ({selectedAreaName}):</span>
                        <span className="font-semibold text-emerald-700">
                          {cartSummary.deliveryCharge === 0
                            ? 'FREE (₹0.00)'
                            : `₹${cartSummary.deliveryCharge.toFixed(2)}`}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm font-bold text-slate-900 pt-2 border-t border-slate-200">
                        <span>Total Payable:</span>
                        <span>₹{cartSummary.grandTotal.toFixed(2)}</span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={placingOrder}
                      className="w-full py-3 px-4 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-xl transition-colors cursor-pointer"
                    >
                      {placingOrder
                        ? 'Verifying & Placing Order...'
                        : `Confirm Order (₹${cartSummary.grandTotal.toFixed(2)})`}
                    </button>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CUSTOMER LOGIN / REGISTRATION MODAL */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Customer Login & Healthcare Registration
              </h3>
              <button
                type="button"
                onClick={() => setShowAuthModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={regForm.fullName}
                  onChange={(e) => setRegForm({ ...regForm, fullName: e.target.value })}
                  placeholder="Enter your full name"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Mobile Number</label>
                <input
                  type="text"
                  value={regForm.mobile}
                  onChange={(e) => setRegForm({ ...regForm, mobile: e.target.value })}
                  placeholder="+91 98300..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-lg tabular-nums"
                />
              </div>

              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="w-full py-2.5 px-4 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <User className="w-4 h-4" />
                Continue with Google Sign-In
              </button>
            </div>
          </div>
        </div>
      )}

      {/* LEGAL & STATUTORY COMPLIANCE POLICY MODAL */}
      {legalModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {legalModal === 'PRIVACY'
                  ? 'Patient Data & Prescription Privacy Policy'
                  : legalModal === 'TERMS'
                  ? 'Terms & Conditions (Drugs and Cosmetics Act Compliance)'
                  : 'Medicine Return & Refund Policy'}
              </h3>
              <button
                type="button"
                onClick={() => setLegalModal(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2 text-slate-600 leading-relaxed">
              {legalModal === 'PRIVACY' && (
                <>
                  <p>
                    1. All patient medical records, uploaded prescriptions, and consultation notes
                    are strictly confidential and accessible only to our Registered Pharmacist and
                    authorized polyclinic doctors.
                  </p>
                  <p>
                    2. Payment verification is processed server-side with full transaction
                    reference audit logging.
                  </p>
                </>
              )}
              {legalModal === 'TERMS' && (
                <>
                  <p>
                    1. Ma Shitala Medizone operates under valid West Bengal Drug Licences{' '}
                    {settings?.drugLicenseNo1} and {settings?.drugLicenseNo2}.
                  </p>
                  <p>
                    2. Schedule H and H1 prescription drugs are never automatically approved; they
                    are dispensed strictly after verification by Registered Pharmacist{' '}
                    {settings?.registeredPharmacist}.
                  </p>
                  <p>
                    3. Narcotic, psychotropic, or restricted Schedule X drugs are strictly
                    prohibited from online sale.
                  </p>
                </>
              )}
              {legalModal === 'REFUND' && (
                <>
                  <p>
                    1. Full refund or replacement is guaranteed in case of damaged packaging,
                    incorrect item delivery, or batch mismatch reported within 48 hours of
                    delivery.
                  </p>
                  <p>
                    2. Opened strips, refrigerated/cold-chain items (insulins/vaccines), and
                    partially used products cannot be returned for patient safety compliance.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* GST TAX INVOICE PRINT / DOWNLOAD MODAL */}
      <InvoiceModal
        invoice={activeInvoice}
        settings={settings}
        onClose={() => setActiveInvoice(null)}
      />

      {/* FOOTER WITH PHARMACY LICENCES, STORE ADDRESS & POLICIES */}
      <footer className="bg-slate-900 text-slate-400 border-t border-slate-800 px-4 sm:px-8 py-10 text-xs">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-2">
            <p className="text-base font-bold text-white font-display">Ma Shitala Medizone</p>
            <p className="text-slate-400">Your Trusted Healthcare Partner</p>
            <p className="text-slate-400 leading-relaxed">{settings?.address}</p>
            <p className="text-slate-300 tabular-nums">Helpline: {settings?.phone}</p>
          </div>

          <div className="space-y-2 tabular-nums">
            <p className="font-semibold text-white">Statutory Pharmacy Compliance</p>
            <p>Retail Licence (20B): {settings?.drugLicenseNo1 || 'WB/HWR/20B/14892'}</p>
            <p>Wholesale Licence (21B): {settings?.drugLicenseNo2 || 'WB/HWR/21B/14893'}</p>
            <p>FSSAI Reg: {settings?.fssaiLicenseNo || '12824011000942'}</p>
            <p>GSTIN: {settings?.gstin || '19AABCM8492F1Z6'}</p>
            <p className="text-emerald-400">{settings?.registeredPharmacist}</p>
          </div>

          <div className="space-y-2">
            <p className="font-semibold text-white">Platform Navigation</p>
            <div className="flex flex-col space-y-1.5 items-start">
              <button
                type="button"
                onClick={() => setActiveView('MEDICINES')}
                className="hover:text-white cursor-pointer"
              >
                Online Medicine Catalogue
              </button>
              <button
                type="button"
                onClick={() => setActiveView('DOCTORS')}
                className="hover:text-white cursor-pointer"
              >
                Book Doctor Appointment
              </button>
              <button
                type="button"
                onClick={() => setActiveView('DELIVERY')}
                className="hover:text-white cursor-pointer"
              >
                Area-Wise Free Home Delivery
              </button>
              <button
                type="button"
                onClick={() => setActiveView('POS_TERMINAL')}
                className="hover:text-white cursor-pointer"
              >
                Physical Store POS Billing
              </button>
              <button
                type="button"
                onClick={() => setActiveView('ADMIN_ERP')}
                className="hover:text-white cursor-pointer"
              >
                Admin & Staff ERP Console
              </button>
            </div>
          </div>

          <div className="space-y-2">
            <p className="font-semibold text-white">Legal & Patient Policies</p>
            <div className="flex flex-col space-y-1.5 items-start">
              <button
                type="button"
                onClick={() => setLegalModal('PRIVACY')}
                className="hover:text-white cursor-pointer"
              >
                Privacy Policy
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('TERMS')}
                className="hover:text-white cursor-pointer"
              >
                Terms & Conditions
              </button>
              <button
                type="button"
                onClick={() => setLegalModal('REFUND')}
                className="hover:text-white cursor-pointer"
              >
                Refund & Return Policy
              </button>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto mt-8 pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-slate-500">
          <p>© {new Date().getFullYear()} Ma Shitala Medizone. All rights reserved.</p>
          <p>
            Schedule H/H1 medicines are dispensed strictly against valid prescription verified by a
            Registered Pharmacist.
          </p>
        </div>
      </footer>
    </div>
  );
}
