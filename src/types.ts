export type UserRole =
  | 'SUPER_ADMIN'
  | 'STORE_MANAGER'
  | 'PHARMACIST'
  | 'BILLING_STAFF'
  | 'DOCTOR'
  | 'DELIVERY_STAFF'
  | 'CUSTOMER';

export interface UserProfile {
  id: number;
  uid: string;
  fullName: string;
  email: string;
  mobile: string;
  role: UserRole;
  status: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  iconName: string;
  productCount: number;
  status: string;
}

export interface Product {
  id: number;
  name: string;
  imageUrl: string;
  brandName: string;
  genericName: string;
  categoryId: number | null;
  categoryName: string;
  manufacturer: string;
  description: string;
  mrp: string;
  sellingPrice: string;
  discountPercent: number;
  gstPercent: number;
  hsnCode: string;
  batchNumber: string;
  expiryDate: string;
  availableStock: number;
  minStockLevel: number;
  prescriptionRequired: boolean;
  barcode: string;
  isBestSeller: boolean;
  isFeatured: boolean;
  status: string;
}

export interface MedicineBatch {
  id: number;
  productId: number;
  productName: string;
  batchNumber: string;
  expiryDate: string;
  purchasePrice: string;
  mrp: string;
  sellingPrice: string;
  quantityAvailable: number;
  supplierName: string;
  status: string;
}

export interface InventoryMovement {
  id: number;
  productId: number;
  productName: string;
  batchNumber: string;
  movementType: string;
  quantityChange: number;
  balanceAfter: number;
  referenceId: string;
  notes: string;
  performedBy: string;
  createdAt: string;
}

export interface Supplier {
  id: number;
  name: string;
  contactPerson: string;
  mobile: string;
  email: string;
  address: string;
  gstin: string;
  outstandingBalance: string;
  status: string;
}

export interface PurchaseItem {
  id: number;
  purchaseId: number;
  productId: number;
  productName: string;
  batchNumber: string;
  expiryDate: string;
  quantity: number;
  purchasePrice: string;
  totalCost: string;
}

export interface Purchase {
  id: number;
  invoiceNumber: string;
  supplierId: number;
  supplierName: string;
  totalAmount: string;
  paidAmount: string;
  paymentStatus: string;
  purchaseDate: string;
  items?: PurchaseItem[];
}

export interface DeliveryArea {
  id: number;
  areaName: string;
  pincode: string;
  isServiceable: boolean;
  alwaysFreeDelivery: boolean;
  minOrderForFreeDelivery: string;
  deliveryCharge: string;
  estimatedTime: string;
  availableSlots: string;
}

export interface DeliveryStaffMember {
  id: number;
  name: string;
  mobile: string;
  vehicleNumber: string;
  assignedZones: string;
  status: string;
  activeDeliveriesCount: number;
}

export interface DeliveryAssignment {
  id: number;
  orderId: number;
  orderNumber: string;
  deliveryStaffId: number | null;
  staffName: string;
  staffMobile: string;
  areaName: string;
  deliveryStatus: string;
  assignedAt: string;
}

export interface Doctor {
  id: number;
  uid: string;
  name: string;
  photoUrl: string;
  specialization: string;
  qualifications: string;
  experienceYears: number;
  consultationFee: string;
  availableDays: string;
  availableTimeSlots: string;
  clinicAddress: string;
  appointmentType: string;
  registrationNo: string;
  status: string;
}

export interface Appointment {
  id: number;
  appointmentNumber: string;
  uid: string;
  doctorId: number;
  doctorName: string;
  doctorSpecialization: string;
  appointmentDate: string;
  timeSlot: string;
  appointmentType: string;
  patientName: string;
  patientAge: number;
  patientGender: string;
  patientMobile: string;
  reason: string;
  consultationFee: string;
  status: string;
  doctorNotes: string;
  createdAt: string;
}

export interface Coupon {
  id: number;
  code: string;
  description: string;
  discountType: string;
  discountValue: string;
  minOrderAmount: string;
  maxDiscount: string;
  isActive: boolean;
  expiryDate: string;
}

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  productName: string;
  batchNumber: string;
  quantity: number;
  unitPrice: string;
  gstPercent: number;
  totalPrice: string;
  prescriptionRequired: boolean;
}

export interface Order {
  id: number;
  orderNumber: string;
  uid: string;
  customerName: string;
  customerMobile: string;
  deliveryAddress: string;
  pincode: string;
  deliveryArea: string;
  subtotal: string;
  discountAmount: string;
  deliveryCharge: string;
  taxAmount: string;
  totalAmount: string;
  couponCode: string;
  requiresPrescription: boolean;
  prescriptionId: number | null;
  prescriptionStatus: string;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  assignedDeliveryStaff: string;
  deliverySlot: string;
  createdAt: string;
  items?: OrderItem[];
}

export interface Prescription {
  id: number;
  uid: string;
  customerName: string;
  customerMobile: string;
  fileName: string;
  fileType: string;
  fileDataUrl: string;
  doctorName: string;
  notes: string;
  status: string;
  rejectionReason: string;
  verifiedByPharmacist: string;
  linkedOrderNumber: string;
  createdAt: string;
}

export interface PosSaleItem {
  id: number;
  posSaleId: number;
  productId: number;
  productName: string;
  batchNumber: string;
  expiryDate: string;
  hsnCode: string;
  quantity: number;
  mrp: string;
  sellingPrice: string;
  gstPercent: number;
  totalAmount: string;
}

export interface PosSale {
  id: number;
  invoiceNumber: string;
  customerName: string;
  customerMobile: string;
  doctorName: string;
  subtotal: string;
  discountAmount: string;
  gstAmount: string;
  totalAmount: string;
  paymentMethod: string;
  billedBy: string;
  createdAt: string;
  items?: PosSaleItem[];
}

export interface StoreSettings {
  id: number;
  storeName: string;
  tagline: string;
  drugLicenseNo1: string;
  drugLicenseNo2: string;
  fssaiLicenseNo: string;
  gstin: string;
  registeredPharmacist: string;
  licenseVerified: boolean;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  invoicePrefix: string;
  posInvoicePrefix: string;
  freeDeliveryGlobalEnabled: boolean;
  razorpayTestMode: boolean;
}

export interface StaffMember {
  id: number;
  fullName: string;
  email: string;
  mobile: string;
  role: string;
  licenseNumber: string;
  shiftTiming: string;
  status: string;
}

export interface NotificationItem {
  id: number;
  uid: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

export interface CustomerAddress {
  id: number;
  uid: string;
  label: string;
  recipientName: string;
  mobile: string;
  addressLine: string;
  areaName: string;
  pincode: string;
  isDefault: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface DeliveryCheckResult {
  serviceable: boolean;
  pincode: string;
  matchedAreas: DeliveryArea[];
  selectedArea: DeliveryArea | null;
  isFreeDelivery: boolean;
  deliveryCharge: number;
  minOrderForFree: number;
  estimatedTime: string;
  message: string;
}
