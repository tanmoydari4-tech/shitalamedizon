import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  numeric,
} from 'drizzle-orm/pg-core';

// 1. AUTHENTICATION & ROLES
export const profiles = pgTable('profiles', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  mobile: text('mobile').default(''),
  role: text('role').notNull().default('CUSTOMER'), // SUPER_ADMIN, STORE_MANAGER, PHARMACIST, BILLING_STAFF, DOCTOR, DELIVERY_STAFF, CUSTOMER
  status: text('status').notNull().default('ACTIVE'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const userRoles = pgTable('user_roles', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull(),
  roleName: text('role_name').notNull(), // SUPER_ADMIN, STORE_MANAGER, PHARMACIST, BILLING_STAFF, DOCTOR, DELIVERY_STAFF, CUSTOMER
  permissions: text('permissions').notNull().default('[]'), // JSON string of allowed modules
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const staff = pgTable('staff', {
  id: serial('id').primaryKey(),
  uid: text('uid'),
  fullName: text('full_name').notNull(),
  email: text('email').notNull(),
  mobile: text('mobile').notNull(),
  role: text('role').notNull(), // STORE_MANAGER, PHARMACIST, BILLING_STAFF, DELIVERY_STAFF
  licenseNumber: text('license_number').default(''), // For Registered Pharmacists
  shiftTiming: text('shift_timing').default('9:00 AM - 6:00 PM'),
  status: text('status').notNull().default('ACTIVE'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 2. PHARMACY & PRODUCTS
export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  slug: text('slug').notNull().unique(),
  description: text('description').default(''),
  iconName: text('icon_name').default('Pill'),
  productCount: integer('product_count').notNull().default(0),
  status: text('status').notNull().default('ACTIVE'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const products = pgTable('products', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  imageUrl: text('image_url').notNull(),
  brandName: text('brand_name').notNull(),
  genericName: text('generic_name').notNull(),
  categoryId: integer('category_id').references(() => categories.id),
  categoryName: text('category_name').notNull(),
  manufacturer: text('manufacturer').notNull(),
  description: text('description').notNull(),
  mrp: numeric('mrp', { precision: 10, scale: 2 }).notNull(),
  sellingPrice: numeric('selling_price', { precision: 10, scale: 2 }).notNull(),
  discountPercent: integer('discount_percent').notNull().default(0),
  gstPercent: integer('gst_percent').notNull().default(12),
  hsnCode: text('hsn_code').notNull().default('3004'),
  batchNumber: text('batch_number').notNull(),
  expiryDate: text('expiry_date').notNull(), // YYYY-MM-DD
  availableStock: integer('available_stock').notNull().default(0),
  minStockLevel: integer('min_stock_level').notNull().default(15),
  prescriptionRequired: boolean('prescription_required').notNull().default(false),
  barcode: text('barcode').notNull().default(''),
  isBestSeller: boolean('is_best_seller').notNull().default(false),
  isFeatured: boolean('is_featured').notNull().default(false),
  status: text('status').notNull().default('ACTIVE'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const productImages = pgTable('product_images', {
  id: serial('id').primaryKey(),
  productId: integer('product_id').references(() => products.id).notNull(),
  imageUrl: text('image_url').notNull(),
  isPrimary: boolean('is_primary').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

export const medicineBatches = pgTable('medicine_batches', {
  id: serial('id').primaryKey(),
  productId: integer('product_id').references(() => products.id).notNull(),
  productName: text('product_name').notNull(),
  batchNumber: text('batch_number').notNull(),
  expiryDate: text('expiry_date').notNull(), // YYYY-MM-DD
  purchasePrice: numeric('purchase_price', { precision: 10, scale: 2 }).notNull(),
  mrp: numeric('mrp', { precision: 10, scale: 2 }).notNull(),
  sellingPrice: numeric('selling_price', { precision: 10, scale: 2 }).notNull(),
  quantityAvailable: integer('quantity_available').notNull().default(0),
  supplierName: text('supplier_name').default(''),
  status: text('status').notNull().default('ACTIVE'), // ACTIVE, NEAR_EXPIRY, EXPIRED, DAMAGED
  createdAt: timestamp('created_at').defaultNow(),
});

export const inventoryMovements = pgTable('inventory_movements', {
  id: serial('id').primaryKey(),
  productId: integer('product_id').references(() => products.id).notNull(),
  productName: text('product_name').notNull(),
  batchNumber: text('batch_number').notNull(),
  movementType: text('movement_type').notNull(), // PURCHASE_IN, ONLINE_ORDER_OUT, POS_SALE_OUT, ADJUSTMENT, DAMAGED, RETURN
  quantityChange: integer('quantity_change').notNull(),
  balanceAfter: integer('balance_after').notNull(),
  referenceId: text('reference_id').default(''),
  notes: text('notes').default(''),
  performedBy: text('performed_by').default('System'),
  createdAt: timestamp('created_at').defaultNow(),
});

// 3. SUPPLIERS & PURCHASES
export const suppliers = pgTable('suppliers', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  contactPerson: text('contact_person').notNull(),
  mobile: text('mobile').notNull(),
  email: text('email').notNull(),
  address: text('address').notNull(),
  gstin: text('gstin').notNull(),
  outstandingBalance: numeric('outstanding_balance', { precision: 12, scale: 2 }).notNull().default('0.00'),
  status: text('status').notNull().default('ACTIVE'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const purchases = pgTable('purchases', {
  id: serial('id').primaryKey(),
  invoiceNumber: text('invoice_number').notNull().unique(),
  supplierId: integer('supplier_id').references(() => suppliers.id).notNull(),
  supplierName: text('supplier_name').notNull(),
  totalAmount: numeric('total_amount', { precision: 12, scale: 2 }).notNull(),
  paidAmount: numeric('paid_amount', { precision: 12, scale: 2 }).notNull(),
  paymentStatus: text('payment_status').notNull().default('PAID'), // PAID, PARTIAL, PENDING
  purchaseDate: text('purchase_date').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const purchaseItems = pgTable('purchase_items', {
  id: serial('id').primaryKey(),
  purchaseId: integer('purchase_id').references(() => purchases.id).notNull(),
  productId: integer('product_id').references(() => products.id).notNull(),
  productName: text('product_name').notNull(),
  batchNumber: text('batch_number').notNull(),
  expiryDate: text('expiry_date').notNull(),
  quantity: integer('quantity').notNull(),
  purchasePrice: numeric('purchase_price', { precision: 10, scale: 2 }).notNull(),
  totalCost: numeric('total_cost', { precision: 12, scale: 2 }).notNull(),
});

// 4. CUSTOMERS, ADDRESSES, COUPONS, ONLINE ORDERS, PAYMENTS, INVOICES
export const customers = pgTable('customers', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  fullName: text('full_name').notNull(),
  mobile: text('mobile').notNull(),
  email: text('email').notNull(),
  loyaltyPoints: integer('loyalty_points').notNull().default(0),
  wishlistJson: text('wishlist_json').notNull().default('[]'), // Array of product IDs
  createdAt: timestamp('created_at').defaultNow(),
});

export const addresses = pgTable('addresses', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull(),
  label: text('label').notNull().default('Home'), // Home, Work, Other
  recipientName: text('recipient_name').notNull(),
  mobile: text('mobile').notNull(),
  addressLine: text('address_line').notNull(),
  areaName: text('area_name').notNull(),
  pincode: text('pincode').notNull(),
  isDefault: boolean('is_default').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const coupons = pgTable('coupons', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  description: text('description').notNull(),
  discountType: text('discount_type').notNull().default('PERCENTAGE'), // PERCENTAGE, FLAT
  discountValue: numeric('discount_value', { precision: 10, scale: 2 }).notNull(),
  minOrderAmount: numeric('min_order_amount', { precision: 10, scale: 2 }).notNull().default('0.00'),
  maxDiscount: numeric('max_discount', { precision: 10, scale: 2 }).notNull().default('500.00'),
  isActive: boolean('is_active').notNull().default(true),
  expiryDate: text('expiry_date').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const orders = pgTable('orders', {
  id: serial('id').primaryKey(),
  orderNumber: text('order_number').notNull().unique(),
  uid: text('uid').notNull(),
  customerName: text('customer_name').notNull(),
  customerMobile: text('customer_mobile').notNull(),
  deliveryAddress: text('delivery_address').notNull(),
  pincode: text('pincode').notNull(),
  deliveryArea: text('delivery_area').notNull(),
  subtotal: numeric('subtotal', { precision: 10, scale: 2 }).notNull(),
  discountAmount: numeric('discount_amount', { precision: 10, scale: 2 }).notNull().default('0.00'),
  deliveryCharge: numeric('delivery_charge', { precision: 10, scale: 2 }).notNull().default('0.00'),
  taxAmount: numeric('tax_amount', { precision: 10, scale: 2 }).notNull().default('0.00'),
  totalAmount: numeric('total_amount', { precision: 10, scale: 2 }).notNull(),
  couponCode: text('coupon_code').default(''),
  requiresPrescription: boolean('requires_prescription').notNull().default(false),
  prescriptionId: integer('prescription_id'),
  prescriptionStatus: text('prescription_status').notNull().default('NOT_REQUIRED'), // NOT_REQUIRED, PENDING_REVIEW, APPROVED, REJECTED
  paymentMethod: text('payment_method').notNull().default('COD'), // COD, UPI, CARD, NET_BANKING, RAZORPAY
  paymentStatus: text('payment_status').notNull().default('PENDING'), // PENDING, PAID, REFUNDED
  orderStatus: text('order_status').notNull().default('Pending'), // Pending, Prescription Review, Confirmed, Processing, Packed, Shipped, Delivered, Cancelled, Refunded
  assignedDeliveryStaff: text('assigned_delivery_staff').default(''),
  deliverySlot: text('delivery_slot').default('Today 4:00 PM - 7:00 PM'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const orderItems = pgTable('order_items', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').references(() => orders.id).notNull(),
  productId: integer('product_id').references(() => products.id).notNull(),
  productName: text('product_name').notNull(),
  batchNumber: text('batch_number').notNull(),
  quantity: integer('quantity').notNull(),
  unitPrice: numeric('unit_price', { precision: 10, scale: 2 }).notNull(),
  gstPercent: integer('gst_percent').notNull().default(12),
  totalPrice: numeric('total_price', { precision: 10, scale: 2 }).notNull(),
  prescriptionRequired: boolean('prescription_required').notNull().default(false),
});

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').references(() => orders.id),
  transactionRef: text('transaction_ref').notNull().unique(),
  uid: text('uid').notNull(),
  amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
  method: text('method').notNull(), // UPI, CARD, NET_BANKING, COD, RAZORPAY
  status: text('status').notNull().default('SUCCESS'), // PENDING, SUCCESS, FAILED, REFUNDED
  verifiedServerSide: boolean('verified_server_side').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

export const invoices = pgTable('invoices', {
  id: serial('id').primaryKey(),
  invoiceNumber: text('invoice_number').notNull().unique(),
  invoiceType: text('invoice_type').notNull().default('ONLINE'), // ONLINE, POS
  referenceId: text('reference_id').notNull(), // orderNumber or posInvoiceNumber
  customerName: text('customer_name').notNull(),
  customerMobile: text('customer_mobile').notNull(),
  subtotal: numeric('subtotal', { precision: 10, scale: 2 }).notNull(),
  gstAmount: numeric('gst_amount', { precision: 10, scale: 2 }).notNull(),
  discountAmount: numeric('discount_amount', { precision: 10, scale: 2 }).notNull().default('0.00'),
  totalAmount: numeric('total_amount', { precision: 10, scale: 2 }).notNull(),
  paymentMethod: text('payment_method').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// 5. PRESCRIPTION MANAGEMENT
export const prescriptions = pgTable('prescriptions', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull(),
  customerName: text('customer_name').notNull(),
  customerMobile: text('customer_mobile').notNull(),
  fileName: text('file_name').notNull(),
  fileType: text('file_type').notNull(), // image/jpeg, image/png, application/pdf
  fileDataUrl: text('file_data_url').notNull(), // Secure base64 or private storage reference
  doctorName: text('doctor_name').default(''),
  notes: text('notes').default(''),
  status: text('status').notNull().default('Pending Review'), // Pending Review, Under Verification, Approved, Rejected
  rejectionReason: text('rejection_reason').default(''),
  verifiedByPharmacist: text('verified_by_pharmacist').default(''),
  linkedOrderNumber: text('linked_order_number').default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

// 6. DOCTOR APPOINTMENT BOOKING SYSTEM
export const doctors = pgTable('doctors', {
  id: serial('id').primaryKey(),
  uid: text('uid').default(''),
  name: text('name').notNull(),
  photoUrl: text('photo_url').notNull(),
  specialization: text('specialization').notNull(),
  qualifications: text('qualifications').notNull(),
  experienceYears: integer('experience_years').notNull(),
  consultationFee: numeric('consultation_fee', { precision: 10, scale: 2 }).notNull(),
  availableDays: text('available_days').notNull(), // e.g., "Mon, Wed, Fri, Sat"
  availableTimeSlots: text('available_time_slots').notNull(), // JSON or comma-separated slots
  clinicAddress: text('clinic_address').notNull(),
  appointmentType: text('appointment_type').notNull().default('In-Clinic & Online'), // In-Clinic Consultation, Online Consultation, In-Clinic & Online
  registrationNo: text('registration_no').notNull().default('WBMC-48291'),
  status: text('status').notNull().default('ACTIVE'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const doctorSchedules = pgTable('doctor_schedules', {
  id: serial('id').primaryKey(),
  doctorId: integer('doctor_id').references(() => doctors.id).notNull(),
  dayOfWeek: text('day_of_week').notNull(), // Monday, Tuesday, etc.
  startTime: text('start_time').notNull(),
  endTime: text('end_time').notNull(),
  maxPatients: integer('max_patients').notNull().default(20),
  isAvailable: boolean('is_available').notNull().default(true),
});

export const doctorTimeSlots = pgTable('doctor_time_slots', {
  id: serial('id').primaryKey(),
  doctorId: integer('doctor_id').references(() => doctors.id).notNull(),
  slotLabel: text('slot_label').notNull(), // e.g., "10:00 AM", "10:30 AM"
  consultationType: text('consultation_type').notNull().default('In-Clinic Consultation'),
  isActive: boolean('is_active').notNull().default(true),
});

export const appointments = pgTable('appointments', {
  id: serial('id').primaryKey(),
  appointmentNumber: text('appointment_number').notNull().unique(),
  uid: text('uid').notNull(),
  doctorId: integer('doctor_id').references(() => doctors.id).notNull(),
  doctorName: text('doctor_name').notNull(),
  doctorSpecialization: text('doctor_specialization').notNull(),
  appointmentDate: text('appointment_date').notNull(), // YYYY-MM-DD
  timeSlot: text('time_slot').notNull(), // e.g., "10:30 AM"
  appointmentType: text('appointment_type').notNull().default('In-Clinic Consultation'),
  patientName: text('patient_name').notNull(),
  patientAge: integer('patient_age').notNull(),
  patientGender: text('patient_gender').notNull().default('Male'),
  patientMobile: text('patient_mobile').notNull(),
  reason: text('reason').default('General Checkup'),
  consultationFee: numeric('consultation_fee', { precision: 10, scale: 2 }).notNull(),
  status: text('status').notNull().default('Confirmed'), // Pending, Confirmed, Completed, Cancelled, Rescheduled
  doctorNotes: text('doctor_notes').default(''),
  createdAt: timestamp('created_at').defaultNow(),
});

// 7. AREA-WISE FREE HOME DELIVERY SYSTEM
export const deliveryAreas = pgTable('delivery_areas', {
  id: serial('id').primaryKey(),
  areaName: text('area_name').notNull().unique(),
  pincode: text('pincode').notNull(),
  isServiceable: boolean('is_serviceable').notNull().default(true),
  alwaysFreeDelivery: boolean('always_free_delivery').notNull().default(true),
  minOrderForFreeDelivery: numeric('min_order_for_free_delivery', { precision: 10, scale: 2 }).notNull().default('0.00'),
  deliveryCharge: numeric('delivery_charge', { precision: 10, scale: 2 }).notNull().default('0.00'),
  estimatedTime: text('estimated_time').notNull().default('45 - 90 mins'),
  availableSlots: text('available_slots').notNull().default('Morning (9AM-12PM), Afternoon (2PM-5PM), Evening (6PM-9PM)'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const deliveryPincodes = pgTable('delivery_pincodes', {
  id: serial('id').primaryKey(),
  pincode: text('pincode').notNull().unique(),
  district: text('district').notNull().default('Howrah'),
  state: text('state').notNull().default('West Bengal'),
  isServiceable: boolean('is_serviceable').notNull().default(true),
  defaultDeliveryCharge: numeric('default_delivery_charge', { precision: 10, scale: 2 }).notNull().default('40.00'),
  freeAboveAmount: numeric('free_above_amount', { precision: 10, scale: 2 }).notNull().default('499.00'),
});

export const deliveryRules = pgTable('delivery_rules', {
  id: serial('id').primaryKey(),
  ruleName: text('rule_name').notNull(),
  ruleType: text('rule_type').notNull(), // ALWAYS_FREE_AREA, MIN_ORDER_FREE, STANDARD_PAID
  minOrderValue: numeric('min_order_value', { precision: 10, scale: 2 }).notNull().default('0.00'),
  chargeAmount: numeric('charge_amount', { precision: 10, scale: 2 }).notNull().default('0.00'),
  isActive: boolean('is_active').notNull().default(true),
});

export const deliveryStaff = pgTable('delivery_staff', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  mobile: text('mobile').notNull(),
  vehicleNumber: text('vehicle_number').notNull(),
  assignedZones: text('assigned_zones').notNull(), // e.g., "Domjur, Baruipara, Makardah"
  status: text('status').notNull().default('AVAILABLE'), // AVAILABLE, ON_DELIVERY, OFFLINE
  activeDeliveriesCount: integer('active_deliveries_count').notNull().default(0),
});

export const deliveryAssignments = pgTable('delivery_assignments', {
  id: serial('id').primaryKey(),
  orderId: integer('order_id').references(() => orders.id).notNull(),
  orderNumber: text('order_number').notNull(),
  deliveryStaffId: integer('delivery_staff_id').references(() => deliveryStaff.id),
  staffName: text('staff_name').notNull(),
  staffMobile: text('staff_mobile').notNull(),
  areaName: text('area_name').notNull(),
  deliveryStatus: text('delivery_status').notNull().default('Assigned'), // Assigned, Out for Delivery, Delivered, Failed
  assignedAt: timestamp('assigned_at').defaultNow(),
  deliveredAt: timestamp('delivered_at'),
});

// 8. PHYSICAL STORE POS BILLING SYSTEM
export const posSales = pgTable('pos_sales', {
  id: serial('id').primaryKey(),
  invoiceNumber: text('invoice_number').notNull().unique(),
  customerName: text('customer_name').notNull().default('Walk-in Customer'),
  customerMobile: text('customer_mobile').notNull().default(''),
  doctorName: text('doctor_name').default('Self / OTC'),
  subtotal: numeric('subtotal', { precision: 10, scale: 2 }).notNull(),
  discountAmount: numeric('discount_amount', { precision: 10, scale: 2 }).notNull().default('0.00'),
  gstAmount: numeric('gst_amount', { precision: 10, scale: 2 }).notNull(),
  totalAmount: numeric('total_amount', { precision: 10, scale: 2 }).notNull(),
  paymentMethod: text('payment_method').notNull().default('CASH'), // CASH, UPI, CARD, SPLIT
  billedBy: text('billed_by').notNull().default('POS Counter 1'),
  createdAt: timestamp('created_at').defaultNow(),
});

export const posSaleItems = pgTable('pos_sale_items', {
  id: serial('id').primaryKey(),
  posSaleId: integer('pos_sale_id').references(() => posSales.id).notNull(),
  productId: integer('product_id').references(() => products.id).notNull(),
  productName: text('product_name').notNull(),
  batchNumber: text('batch_number').notNull(),
  expiryDate: text('expiry_date').notNull(),
  hsnCode: text('hsn_code').notNull().default('3004'),
  quantity: integer('quantity').notNull(),
  mrp: numeric('mrp', { precision: 10, scale: 2 }).notNull(),
  sellingPrice: numeric('selling_price', { precision: 10, scale: 2 }).notNull(),
  gstPercent: integer('gst_percent').notNull().default(12),
  totalAmount: numeric('total_amount', { precision: 10, scale: 2 }).notNull(),
});

// 9. SYSTEM, NOTIFICATIONS, STORE SETTINGS & AUDIT LOGS
export const notifications = pgTable('notifications', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().default('ALL'), // 'ALL', 'ADMIN', or specific user uid
  title: text('title').notNull(),
  message: text('message').notNull(),
  type: text('type').notNull().default('ORDER'), // ORDER, PRESCRIPTION, APPOINTMENT, STOCK_ALERT, EXPIRY_ALERT, PAYMENT
  isRead: boolean('is_read').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow(),
});

export const storeSettings = pgTable('store_settings', {
  id: serial('id').primaryKey(),
  storeName: text('store_name').notNull().default('Ma Shitala Medizone'),
  tagline: text('tagline').notNull().default('Your Trusted Healthcare Partner'),
  drugLicenseNo1: text('drug_license_no_1').notNull().default('WB/HWR/20B/14892'),
  drugLicenseNo2: text('drug_license_no_2').notNull().default('WB/HWR/21B/14893'),
  fssaiLicenseNo: text('fssai_license_no').notNull().default('12824011000942'),
  gstin: text('gstin').notNull().default('19AABCM8492F1Z6'),
  registeredPharmacist: text('registered_pharmacist').notNull().default('R.P. Subhajit Mondal (Reg: WBPC-83920)'),
  licenseVerified: boolean('license_verified').notNull().default(true),
  phone: text('phone').notNull().default('+91 98304 57210'),
  whatsapp: text('whatsapp').notNull().default('+91 98304 57210'),
  email: text('email').notNull().default('care@mashitalamedizone.in'),
  address: text('address').notNull().default('Domjur - Baruipara Main Road, Near Sasthitala Bazar, Howrah, West Bengal - 711405'),
  invoicePrefix: text('invoice_prefix').notNull().default('MSM-INV-'),
  posInvoicePrefix: text('pos_invoice_prefix').notNull().default('MSM-POS-'),
  freeDeliveryGlobalEnabled: boolean('free_delivery_global_enabled').notNull().default(true),
  razorpayTestMode: boolean('razorpay_test_mode').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUid: text('actor_uid').notNull().default('SYSTEM'),
  actorName: text('actor_name').notNull().default('System Admin'),
  actorRole: text('actor_role').notNull().default('SUPER_ADMIN'),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id').notNull(),
  details: text('details').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});
