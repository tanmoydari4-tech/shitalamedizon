import { db } from './index.ts';
import {
  profiles,
  userRoles,
  staff,
  categories,
  products,
  medicineBatches,
  inventoryMovements,
  suppliers,
  purchases,
  purchaseItems,
  customers,
  addresses,
  coupons,
  orders,
  orderItems,
  payments,
  invoices,
  prescriptions,
  doctors,
  doctorSchedules,
  doctorTimeSlots,
  appointments,
  deliveryAreas,
  deliveryPincodes,
  deliveryRules,
  deliveryStaff,
  deliveryAssignments,
  posSales,
  posSaleItems,
  notifications,
  storeSettings,
  auditLogs,
} from './schema.ts';
import { eq, desc, and } from 'drizzle-orm';

let isSeeded = false;

export async function ensureSeeded() {
  if (isSeeded) return;
  try {
    const existingCategories = await db.select().from(categories);
    if (existingCategories.length > 0) {
      isSeeded = true;
      return;
    }

    // 1. Seed Store Settings
    await db.insert(storeSettings).values({
      storeName: 'Ma Shitala Medizone',
      tagline: 'Your Trusted Healthcare Partner',
      drugLicenseNo1: 'WB/HWR/20B/14892',
      drugLicenseNo2: 'WB/HWR/21B/14893',
      fssaiLicenseNo: '12824011000942',
      gstin: '19AABCM8492F1Z6',
      registeredPharmacist: 'R.P. Subhajit Mondal (Reg: WBPC-83920)',
      licenseVerified: true,
      phone: '+91 98304 57210',
      whatsapp: '+91 98304 57210',
      email: 'care@mashitalamedizone.in',
      address: 'Domjur - Baruipara Main Road, Near Sasthitala Bazar, Howrah, West Bengal - 711405',
      invoicePrefix: 'MSM-INV-',
      posInvoicePrefix: 'MSM-POS-',
      freeDeliveryGlobalEnabled: true,
      razorpayTestMode: true,
    });

    // 2. Seed 12 Medicine Categories
    const categoryData = [
      { name: 'General Medicines', slug: 'general-medicines', description: 'Everyday fever, pain, cold, digestive & antacid care', iconName: 'Pill', productCount: 4 },
      { name: 'Prescription Medicines', slug: 'prescription-medicines', description: 'Schedule H & H1 chronic and acute therapies (Rx Required)', iconName: 'FileCheck', productCount: 4 },
      { name: 'Ayurvedic Products', slug: 'ayurvedic-products', description: 'Classical herbal formulations, immunity & liver tonics', iconName: 'Leaf', productCount: 2 },
      { name: 'Vitamins & Supplements', slug: 'vitamins-supplements', description: 'Multivitamins, Vitamin D3, Calcium, Omega-3 & B-Complex', iconName: 'Sparkles', productCount: 3 },
      { name: 'Healthcare Products', slug: 'healthcare-products', description: 'ORS, protein powders, adult nutrition & wellness drinks', iconName: 'HeartPulse', productCount: 2 },
      { name: 'Personal Care', slug: 'personal-care', description: 'Dermatologist-tested skin, oral & medicated hygiene care', iconName: 'ShieldCheck', productCount: 1 },
      { name: 'Baby Care', slug: 'baby-care', description: 'Infant formula, pediatric drops, rash creams & wipes', iconName: 'Baby', productCount: 1 },
      { name: 'First Aid', slug: 'first-aid', description: 'Antiseptic liquids, sterile bandages, burn creams & sprays', iconName: 'Cross', productCount: 2 },
      { name: 'Diabetes Care', slug: 'diabetes-care', description: 'Glucometers, test strips, sugar-free sweeteners & foot care', iconName: 'Activity', productCount: 2 },
      { name: 'Medical Devices', slug: 'medical-devices', description: 'Digital BP monitors, pulse oximeters, nebulizers & thermometers', iconName: 'Stethoscope', productCount: 2 },
      { name: 'Surgical Products', slug: 'surgical-products', description: '3-ply surgical masks, nitrile gloves, syringes & cotton rolls', iconName: 'Scissors', productCount: 1 },
      { name: 'Medical Equipment', slug: 'medical-equipment', description: 'Orthopedic supports, knee braces, walkers & hot water bags', iconName: 'BriefcaseMedical', productCount: 1 },
    ];

    const insertedCats = await db.insert(categories).values(categoryData).returning();
    const catMap = new Map(insertedCats.map((c) => [c.name, c.id]));

    // 3. Seed Suppliers
    const insertedSuppliers = await db.insert(suppliers).values([
      {
        name: 'Bengal Pharma Distributors Pvt. Ltd.',
        contactPerson: 'Somenath Chatterjee',
        mobile: '+91 98310 44219',
        email: 'orders@bengalpharma.in',
        address: '14B Pollock Street, Ezra Street Medical Hub, Kolkata - 700001',
        gstin: '19AAACB2819M1Z5',
        outstandingBalance: '14500.00',
        status: 'ACTIVE',
      },
      {
        name: 'Howrah Medico Agencies',
        contactPerson: 'Arindam Ghosh',
        mobile: '+91 94331 88920',
        email: 'supply@howrahmedico.com',
        address: 'GT Road, Maidan Market Complex, Howrah - 711101',
        gstin: '19AABCH7912F1Z2',
        outstandingBalance: '0.00',
        status: 'ACTIVE',
      },
      {
        name: 'Eastern Surgical & Wellness Corp.',
        contactPerson: 'Debashis Roy',
        mobile: '+91 90512 63100',
        email: 'sales@easternsurgical.in',
        address: 'Salt Lake Sector V, Kolkata - 700091',
        gstin: '19AADCE5510N1Z8',
        outstandingBalance: '6200.00',
        status: 'ACTIVE',
      },
    ]).returning();

    const prodImg = '/src/assets/images/medicine_healthcare_kit_1794674726483.jpg';

    // 4. Seed Products
    const initialProducts = [
      {
        name: 'Dolo 650mg Tablet (Strip of 15)',
        imageUrl: prodImg,
        brandName: 'Dolo',
        genericName: 'Paracetamol 650mg',
        categoryId: catMap.get('General Medicines') || 1,
        categoryName: 'General Medicines',
        manufacturer: 'Micro Labs Ltd.',
        description: 'Effective antipyretic and analgesic used for fever relief, headache, body ache, and post-vaccination soreness.',
        mrp: '33.75',
        sellingPrice: '29.00',
        discountPercent: 14,
        gstPercent: 12,
        hsnCode: '30049099',
        batchNumber: 'DL65-2601',
        expiryDate: '2028-04-30',
        availableStock: 240,
        minStockLevel: 40,
        prescriptionRequired: false,
        barcode: '8901148241015',
        isBestSeller: true,
        isFeatured: true,
        status: 'ACTIVE',
      },
      {
        name: 'Pan-D Capsule PR (Strip of 15)',
        imageUrl: prodImg,
        brandName: 'Pan-D',
        genericName: 'Pantoprazole 40mg + Domperidone 30mg',
        categoryId: catMap.get('Prescription Medicines') || 2,
        categoryName: 'Prescription Medicines',
        manufacturer: 'Alkem Laboratories Ltd.',
        description: 'Gastro-resistant prolonged-release capsule for acid reflux, GERD, peptic ulcer, and chronic gastritis.',
        mrp: '210.00',
        sellingPrice: '178.50',
        discountPercent: 15,
        gstPercent: 12,
        hsnCode: '30049039',
        batchNumber: 'PND-9914',
        expiryDate: '2027-11-30',
        availableStock: 110,
        minStockLevel: 25,
        prescriptionRequired: true,
        barcode: '8901234991401',
        isBestSeller: true,
        isFeatured: true,
        status: 'ACTIVE',
      },
      {
        name: 'Augmentin 625 Duo Tablet (Strip of 10)',
        imageUrl: prodImg,
        brandName: 'Augmentin',
        genericName: 'Amoxycillin 500mg + Clavulanic Acid 125mg',
        categoryId: catMap.get('Prescription Medicines') || 2,
        categoryName: 'Prescription Medicines',
        manufacturer: 'GlaxoSmithKline Pharmaceuticals Ltd.',
        description: 'Broad-spectrum penicillin antibiotic indicated for bacterial respiratory, ENT, dental, and urinary tract infections.',
        mrp: '223.40',
        sellingPrice: '196.00',
        discountPercent: 12,
        gstPercent: 12,
        hsnCode: '30041050',
        batchNumber: 'AUG-4821',
        expiryDate: '2027-08-31',
        availableStock: 85,
        minStockLevel: 20,
        prescriptionRequired: true,
        barcode: '8901578004821',
        isBestSeller: true,
        isFeatured: false,
        status: 'ACTIVE',
      },
      {
        name: 'Telma 40mg Tablet (Strip of 30)',
        imageUrl: prodImg,
        brandName: 'Telma',
        genericName: 'Telmisartan 40mg',
        categoryId: catMap.get('Prescription Medicines') || 2,
        categoryName: 'Prescription Medicines',
        manufacturer: 'Glenmark Pharmaceuticals Ltd.',
        description: 'Angiotensin receptor blocker (ARB) for essential hypertension and cardiovascular risk reduction.',
        mrp: '245.00',
        sellingPrice: '208.00',
        discountPercent: 15,
        gstPercent: 12,
        hsnCode: '30049085',
        batchNumber: 'TLM-7102',
        expiryDate: '2028-01-31',
        availableStock: 95,
        minStockLevel: 20,
        prescriptionRequired: true,
        barcode: '8904091171029',
        isBestSeller: true,
        isFeatured: true,
        status: 'ACTIVE',
      },
      {
        name: 'Glycomet-GP 2 Tablet PR (Strip of 15)',
        imageUrl: prodImg,
        brandName: 'Glycomet-GP',
        genericName: 'Glimepiride 2mg + Metformin 500mg SR',
        categoryId: catMap.get('Prescription Medicines') || 2,
        categoryName: 'Prescription Medicines',
        manufacturer: 'USV Pvt. Ltd.',
        description: 'Dual oral anti-diabetic therapy for glycemic control in Type 2 Diabetes Mellitus.',
        mrp: '198.00',
        sellingPrice: '168.00',
        discountPercent: 15,
        gstPercent: 12,
        hsnCode: '30049067',
        batchNumber: 'GLP-3319',
        expiryDate: '2027-09-30',
        availableStock: 120,
        minStockLevel: 25,
        prescriptionRequired: true,
        barcode: '8901123033194',
        isBestSeller: false,
        isFeatured: true,
        status: 'ACTIVE',
      },
      {
        name: 'Shelcal 500mg Calcium + Vitamin D3 (Strip of 15)',
        imageUrl: prodImg,
        brandName: 'Shelcal',
        genericName: 'Elemental Calcium 500mg + Vitamin D3 250 IU',
        categoryId: catMap.get('Vitamins & Supplements') || 4,
        categoryName: 'Vitamins & Supplements',
        manufacturer: 'Torrent Pharmaceuticals Ltd.',
        description: 'Bone health supplement supporting calcium absorption, bone mineral density, and joint strength.',
        mrp: '144.00',
        sellingPrice: '124.00',
        discountPercent: 14,
        gstPercent: 12,
        hsnCode: '30049099',
        batchNumber: 'SHC-5508',
        expiryDate: '2028-02-28',
        availableStock: 160,
        minStockLevel: 30,
        prescriptionRequired: false,
        barcode: '8901394055082',
        isBestSeller: true,
        isFeatured: true,
        status: 'ACTIVE',
      },
      {
        name: 'Uprise-D3 60K Softgel Capsule (Strip of 8)',
        imageUrl: prodImg,
        brandName: 'Uprise-D3',
        genericName: 'Cholecalciferol 60,000 IU',
        categoryId: catMap.get('Vitamins & Supplements') || 4,
        categoryName: 'Vitamins & Supplements',
        manufacturer: 'Alkem Laboratories Ltd.',
        description: 'High-potency weekly Vitamin D3 supplement for vitamin D deficiency and immunity support.',
        mrp: '275.00',
        sellingPrice: '231.00',
        discountPercent: 16,
        gstPercent: 12,
        hsnCode: '30045020',
        batchNumber: 'UPD-8840',
        expiryDate: '2027-06-30',
        availableStock: 12, // Low stock alert example!
        minStockLevel: 20,
        prescriptionRequired: false,
        barcode: '8901234884012',
        isBestSeller: false,
        isFeatured: true,
        status: 'ACTIVE',
      },
      {
        name: 'Omron HEM-7120 Automatic Digital BP Monitor',
        imageUrl: prodImg,
        brandName: 'Omron',
        genericName: 'Oscillometric Blood Pressure Monitor with IntelliSense',
        categoryId: catMap.get('Medical Devices') || 10,
        categoryName: 'Medical Devices',
        manufacturer: 'Omron Healthcare India Pvt. Ltd.',
        description: 'Clinically validated upper-arm blood pressure monitor with body movement detection and hypertension indicator.',
        mrp: '2380.00',
        sellingPrice: '1899.00',
        discountPercent: 20,
        gstPercent: 12,
        hsnCode: '90189011',
        batchNumber: 'OMR-2026A',
        expiryDate: '2030-12-31',
        availableStock: 18,
        minStockLevel: 5,
        prescriptionRequired: false,
        barcode: '4975479409585',
        isBestSeller: true,
        isFeatured: true,
        status: 'ACTIVE',
      },
      {
        name: 'Accu-Chek Instant Glucometer with 10 Test Strips',
        imageUrl: prodImg,
        brandName: 'Accu-Chek',
        genericName: 'Blood Glucose Monitoring System',
        categoryId: catMap.get('Diabetes Care') || 9,
        categoryName: 'Diabetes Care',
        manufacturer: 'Roche Diabetes Care India',
        description: 'Target range indicator glucometer with effortless blood application and Bluetooth sync.',
        mrp: '1499.00',
        sellingPrice: '1199.00',
        discountPercent: 20,
        gstPercent: 12,
        hsnCode: '90278090',
        batchNumber: 'ACC-9120',
        expiryDate: '2027-12-15',
        availableStock: 9, // Low stock alert example!
        minStockLevel: 12,
        prescriptionRequired: false,
        barcode: '4015630982103',
        isBestSeller: true,
        isFeatured: true,
        status: 'ACTIVE',
      },
      {
        name: 'Himalaya Liv.52 DS Tablet (Bottle of 60)',
        imageUrl: prodImg,
        brandName: 'Himalaya',
        genericName: 'Himsra & Kasani Hepatoprotective Formulation',
        categoryId: catMap.get('Ayurvedic Products') || 3,
        categoryName: 'Ayurvedic Products',
        manufacturer: 'Himalaya Wellness Company',
        description: 'Double-strength Ayurvedic liver support formula that restores hepatic efficiency and improves appetite.',
        mrp: '190.00',
        sellingPrice: '165.00',
        discountPercent: 13,
        gstPercent: 12,
        hsnCode: '30049011',
        batchNumber: 'LIV-6021',
        expiryDate: '2028-07-31',
        availableStock: 75,
        minStockLevel: 20,
        prescriptionRequired: false,
        barcode: '8901138502195',
        isBestSeller: false,
        isFeatured: false,
        status: 'ACTIVE',
      },
      {
        name: 'Digene Acidity & Gas Relief Gel Mint (200ml)',
        imageUrl: prodImg,
        brandName: 'Digene',
        genericName: 'Magnesium Hydroxide + Simethicone + Aluminium Hydroxide',
        categoryId: catMap.get('General Medicines') || 1,
        categoryName: 'General Medicines',
        manufacturer: 'Abbott India Ltd.',
        description: 'Fast-acting antacid anti-gas liquid gel providing soothing relief from heartburn, indigestion, and bloating.',
        mrp: '158.00',
        sellingPrice: '139.00',
        discountPercent: 12,
        gstPercent: 12,
        hsnCode: '30049032',
        batchNumber: 'DIG-1182',
        expiryDate: '2026-12-20', // Near expiry example!
        availableStock: 34,
        minStockLevel: 15,
        prescriptionRequired: false,
        barcode: '8901030711824',
        isBestSeller: false,
        isFeatured: false,
        status: 'ACTIVE',
      },
      {
        name: 'Dettol Antiseptic Disinfectant Liquid (550ml)',
        imageUrl: prodImg,
        brandName: 'Dettol',
        genericName: 'Chloroxylenol 4.8% w/v',
        categoryId: catMap.get('First Aid') || 8,
        categoryName: 'First Aid',
        manufacturer: 'Reckitt Benckiser India',
        description: 'Trusted first-aid antiseptic liquid for wound cleansing, cuts, grazes, and household medical hygiene.',
        mrp: '246.00',
        sellingPrice: '220.00',
        discountPercent: 11,
        gstPercent: 18,
        hsnCode: '38089400',
        batchNumber: 'DTL-4410',
        expiryDate: '2028-09-30',
        availableStock: 68,
        minStockLevel: 15,
        prescriptionRequired: false,
        barcode: '8901396115502',
        isBestSeller: false,
        isFeatured: false,
        status: 'ACTIVE',
      },
    ];

    const insertedProducts = await db.insert(products).values(initialProducts).returning();

    // 5. Seed Medicine Batches & Initial Inventory Movements
    for (const p of insertedProducts) {
      const isNearExpiry = p.expiryDate <= '2027-01-15';
      await db.insert(medicineBatches).values({
        productId: p.id,
        productName: p.name,
        batchNumber: p.batchNumber,
        expiryDate: p.expiryDate,
        purchasePrice: (Number(p.sellingPrice) * 0.78).toFixed(2),
        mrp: p.mrp,
        sellingPrice: p.sellingPrice,
        quantityAvailable: p.availableStock,
        supplierName: insertedSuppliers[0].name,
        status: isNearExpiry ? 'NEAR_EXPIRY' : 'ACTIVE',
      });

      await db.insert(inventoryMovements).values({
        productId: p.id,
        productName: p.name,
        batchNumber: p.batchNumber,
        movementType: 'PURCHASE_IN',
        quantityChange: p.availableStock,
        balanceAfter: p.availableStock,
        referenceId: 'PUR-INIT-2026',
        notes: 'Initial verified batch stock entry',
        performedBy: 'R.P. Subhajit Mondal',
      });
    }

    // 6. Seed Purchase History
    const purchase1 = await db.insert(purchases).values({
      invoiceNumber: 'BPD-2026-0891',
      supplierId: insertedSuppliers[0].id,
      supplierName: insertedSuppliers[0].name,
      totalAmount: '48250.00',
      paidAmount: '33750.00',
      paymentStatus: 'PARTIAL',
      purchaseDate: '2026-11-05',
    }).returning();

    await db.insert(purchaseItems).values([
      {
        purchaseId: purchase1[0].id,
        productId: insertedProducts[0].id,
        productName: insertedProducts[0].name,
        batchNumber: insertedProducts[0].batchNumber,
        expiryDate: insertedProducts[0].expiryDate,
        quantity: 200,
        purchasePrice: '21.50',
        totalCost: '4300.00',
      },
      {
        purchaseId: purchase1[0].id,
        productId: insertedProducts[1].id,
        productName: insertedProducts[1].name,
        batchNumber: insertedProducts[1].batchNumber,
        expiryDate: insertedProducts[1].expiryDate,
        quantity: 100,
        purchasePrice: '138.00',
        totalCost: '13800.00',
      },
    ]);

    // 7. Seed 11 Area-Wise Home Delivery Areas & PIN Codes
    const areaList = [
      { areaName: 'Domjur', pincode: '711405', isServiceable: true, alwaysFreeDelivery: true, minOrderForFreeDelivery: '0.00', deliveryCharge: '0.00', estimatedTime: '30 - 45 mins' },
      { areaName: 'Baruipara', pincode: '711405', isServiceable: true, alwaysFreeDelivery: true, minOrderForFreeDelivery: '0.00', deliveryCharge: '0.00', estimatedTime: '30 - 45 mins' },
      { areaName: 'Fokordokan', pincode: '711405', isServiceable: true, alwaysFreeDelivery: true, minOrderForFreeDelivery: '0.00', deliveryCharge: '0.00', estimatedTime: '35 - 50 mins' },
      { areaName: 'Bazar Area', pincode: '711405', isServiceable: true, alwaysFreeDelivery: true, minOrderForFreeDelivery: '0.00', deliveryCharge: '0.00', estimatedTime: '20 - 35 mins' },
      { areaName: 'Sasthitala', pincode: '711405', isServiceable: true, alwaysFreeDelivery: true, minOrderForFreeDelivery: '0.00', deliveryCharge: '0.00', estimatedTime: '20 - 30 mins' },
      { areaName: 'Jaychinditala', pincode: '711405', isServiceable: true, alwaysFreeDelivery: true, minOrderForFreeDelivery: '0.00', deliveryCharge: '0.00', estimatedTime: '30 - 45 mins' },
      { areaName: 'Makardah', pincode: '711409', isServiceable: true, alwaysFreeDelivery: false, minOrderForFreeDelivery: '299.00', deliveryCharge: '30.00', estimatedTime: '45 - 60 mins' },
      { areaName: 'Bhanderdah', pincode: '711405', isServiceable: true, alwaysFreeDelivery: false, minOrderForFreeDelivery: '250.00', deliveryCharge: '25.00', estimatedTime: '40 - 60 mins' },
      { areaName: 'Jhapardah', pincode: '711405', isServiceable: true, alwaysFreeDelivery: true, minOrderForFreeDelivery: '0.00', deliveryCharge: '0.00', estimatedTime: '35 - 50 mins' },
      { areaName: '57 Bus Stand', pincode: '711405', isServiceable: true, alwaysFreeDelivery: true, minOrderForFreeDelivery: '0.00', deliveryCharge: '0.00', estimatedTime: '30 - 45 mins' },
      { areaName: 'Bagh Para', pincode: '711405', isServiceable: true, alwaysFreeDelivery: false, minOrderForFreeDelivery: '399.00', deliveryCharge: '40.00', estimatedTime: '45 - 70 mins' },
    ];
    await db.insert(deliveryAreas).values(areaList);

    await db.insert(deliveryPincodes).values([
      { pincode: '711405', district: 'Howrah (Domjur Core)', state: 'West Bengal', isServiceable: true, defaultDeliveryCharge: '0.00', freeAboveAmount: '0.00' },
      { pincode: '711409', district: 'Howrah (Makardah)', state: 'West Bengal', isServiceable: true, defaultDeliveryCharge: '30.00', freeAboveAmount: '299.00' },
      { pincode: '711411', district: 'Howrah (Andul / Sankrail)', state: 'West Bengal', isServiceable: true, defaultDeliveryCharge: '40.00', freeAboveAmount: '499.00' },
      { pincode: '711302', district: 'Howrah (Santragachi)', state: 'West Bengal', isServiceable: true, defaultDeliveryCharge: '40.00', freeAboveAmount: '499.00' },
    ]);

    await db.insert(deliveryRules).values([
      { ruleName: 'Core Domjur & Sasthitala Zero-Fee Zone', ruleType: 'ALWAYS_FREE_AREA', minOrderValue: '0.00', chargeAmount: '0.00', isActive: true },
      { ruleName: 'Extended Belt Free Delivery on ₹299+', ruleType: 'MIN_ORDER_FREE', minOrderValue: '299.00', chargeAmount: '30.00', isActive: true },
      { ruleName: 'Outer Howrah Pincode Standard Delivery', ruleType: 'STANDARD_PAID', minOrderValue: '499.00', chargeAmount: '40.00', isActive: true },
    ]);

    await db.insert(deliveryStaff).values([
      { name: 'Bikash Das', mobile: '+91 98362 11904', vehicleNumber: 'WB-12-AX-4921', assignedZones: 'Domjur, Baruipara, Sasthitala, Bazar Area', status: 'AVAILABLE', activeDeliveriesCount: 1 },
      { name: 'Sanjoy Koley', mobile: '+91 90074 52811', vehicleNumber: 'WB-12-BY-7732', assignedZones: 'Makardah, Bhanderdah, Jhapardah, Fokordokan', status: 'AVAILABLE', activeDeliveriesCount: 0 },
      { name: 'Tapas Manna', mobile: '+91 91638 40291', vehicleNumber: 'WB-12-CZ-1908', assignedZones: '57 Bus Stand, Bagh Para, Jaychinditala', status: 'AVAILABLE', activeDeliveriesCount: 0 },
    ]);

    // 8. Seed Doctors, Schedules & Time Slots
    const docImg1 = '/src/assets/images/doctor_specialist_1_1794674723591.jpg';
    const docImg2 = '/src/assets/images/doctor_specialist_2_1794674724670.jpg';

    const insertedDoctors = await db.insert(doctors).values([
      {
        name: 'Dr. Subrata Mukhopadhyay',
        photoUrl: docImg1,
        specialization: 'General Physician & Diabetologist',
        qualifications: 'MBBS (Cal), MD (Internal Medicine), CCEBDM',
        experienceYears: 18,
        consultationFee: '400.00',
        availableDays: 'Mon, Tue, Thu, Sat',
        availableTimeSlots: '10:00 AM, 10:30 AM, 11:00 AM, 05:30 PM, 06:00 PM, 06:30 PM',
        clinicAddress: 'Ma Shitala Medizone Polyclinic, Chamber 1, Domjur Main Road, Howrah - 711405',
        appointmentType: 'In-Clinic & Online',
        registrationNo: 'WBMC-49182',
        status: 'ACTIVE',
      },
      {
        name: 'Dr. Ananya Sengupta',
        photoUrl: docImg2,
        specialization: 'Pediatrician & Child Specialist',
        qualifications: 'MBBS, DCH, DNB (Pediatrics)',
        experienceYears: 12,
        consultationFee: '450.00',
        availableDays: 'Mon, Wed, Fri, Sun',
        availableTimeSlots: '09:30 AM, 10:00 AM, 10:30 AM, 04:30 PM, 05:00 PM, 05:30 PM',
        clinicAddress: 'Ma Shitala Medizone Polyclinic, Chamber 2, Domjur Main Road, Howrah - 711405',
        appointmentType: 'In-Clinic Consultation',
        registrationNo: 'WBMC-61049',
        status: 'ACTIVE',
      },
      {
        name: 'Dr. Kaushik Banerjee',
        photoUrl: docImg1,
        specialization: 'Cardiologist & Hypertension Specialist',
        qualifications: 'MBBS, MD (Med), DM (Cardiology)',
        experienceYears: 15,
        consultationFee: '600.00',
        availableDays: 'Wed, Sat, Sun',
        availableTimeSlots: '11:00 AM, 11:30 AM, 12:00 PM, 06:30 PM, 07:00 PM',
        clinicAddress: 'Ma Shitala Medizone Polyclinic, Chamber 3, Domjur Main Road, Howrah - 711405',
        appointmentType: 'In-Clinic & Online',
        registrationNo: 'WBMC-53820',
        status: 'ACTIVE',
      },
      {
        name: 'Dr. Moumita Chatterjee',
        photoUrl: docImg2,
        specialization: 'Dermatologist & Cosmetologist',
        qualifications: 'MBBS, MD (Dermatology, Venereology & Leprosy)',
        experienceYears: 9,
        consultationFee: '450.00',
        availableDays: 'Tue, Thu, Fri, Sat',
        availableTimeSlots: '04:00 PM, 04:30 PM, 05:00 PM, 05:30 PM, 06:00 PM',
        clinicAddress: 'Ma Shitala Medizone Polyclinic, Chamber 2, Domjur Main Road, Howrah - 711405',
        appointmentType: 'In-Clinic & Online',
        registrationNo: 'WBMC-70415',
        status: 'ACTIVE',
      },
    ]).returning();

    for (const doc of insertedDoctors) {
      const slots = doc.availableTimeSlots.split(',').map((s) => s.trim());
      for (const s of slots) {
        await db.insert(doctorTimeSlots).values({
          doctorId: doc.id,
          slotLabel: s,
          consultationType: doc.appointmentType,
          isActive: true,
        });
      }
      await db.insert(doctorSchedules).values({
        doctorId: doc.id,
        dayOfWeek: doc.availableDays,
        startTime: '09:30 AM',
        endTime: '07:30 PM',
        maxPatients: 20,
        isAvailable: true,
      });
    }

    // 9. Seed Coupons
    await db.insert(coupons).values([
      {
        code: 'MEDIZONE15',
        description: 'Flat 15% OFF on medicines & wellness orders above ₹499',
        discountType: 'PERCENTAGE',
        discountValue: '15.00',
        minOrderAmount: '499.00',
        maxDiscount: '300.00',
        isActive: true,
        expiryDate: '2027-12-31',
      },
      {
        code: 'FIRSTCARE50',
        description: 'Flat ₹50 instant discount on orders above ₹299',
        discountType: 'FLAT',
        discountValue: '50.00',
        minOrderAmount: '299.00',
        maxDiscount: '50.00',
        isActive: true,
        expiryDate: '2027-12-31',
      },
    ]);

    // 10. Seed Staff Members
    await db.insert(staff).values([
      { fullName: 'Subhajit Mondal', email: 'pharmacist@mashitalamedizone.in', mobile: '+91 98304 57211', role: 'PHARMACIST', licenseNumber: 'WBPC-83920', shiftTiming: '8:00 AM - 8:00 PM', status: 'ACTIVE' },
      { fullName: 'Pritam Adhikari', email: 'manager@mashitalamedizone.in', mobile: '+91 98304 57212', role: 'STORE_MANAGER', licenseNumber: '', shiftTiming: '9:00 AM - 7:00 PM', status: 'ACTIVE' },
      { fullName: 'Riya Karmakar', email: 'billing@mashitalamedizone.in', mobile: '+91 98304 57213', role: 'BILLING_STAFF', licenseNumber: '', shiftTiming: '9:00 AM - 6:00 PM', status: 'ACTIVE' },
    ]);

    // 11. Seed Initial Sample Online Order, POS Sale, Appointment, Prescription & Notification
    const sampleOrder = await db.insert(orders).values({
      orderNumber: 'MSM-ORD-1001',
      uid: 'sample-customer-1',
      customerName: 'Sourav Samanta',
      customerMobile: '+91 98312 65432',
      deliveryAddress: '42/A Sasthitala Lane, Near Domjur Station Road',
      pincode: '711405',
      deliveryArea: 'Sasthitala',
      subtotal: '341.00',
      discountAmount: '0.00',
      deliveryCharge: '0.00',
      taxAmount: '36.54',
      totalAmount: '341.00',
      couponCode: '',
      requiresPrescription: false,
      prescriptionStatus: 'NOT_REQUIRED',
      paymentMethod: 'UPI',
      paymentStatus: 'PAID',
      orderStatus: 'Confirmed',
      assignedDeliveryStaff: 'Bikash Das',
      deliverySlot: 'Today 4:00 PM - 7:00 PM',
    }).returning();

    await db.insert(orderItems).values([
      {
        orderId: sampleOrder[0].id,
        productId: insertedProducts[0].id,
        productName: insertedProducts[0].name,
        batchNumber: insertedProducts[0].batchNumber,
        quantity: 3,
        unitPrice: '29.00',
        gstPercent: 12,
        totalPrice: '87.00',
        prescriptionRequired: false,
      },
      {
        orderId: sampleOrder[0].id,
        productId: insertedProducts[5].id,
        productName: insertedProducts[5].name,
        batchNumber: insertedProducts[5].batchNumber,
        quantity: 2,
        unitPrice: '124.00',
        gstPercent: 12,
        totalPrice: '248.00',
        prescriptionRequired: false,
      },
    ]);

    await db.insert(payments).values({
      orderId: sampleOrder[0].id,
      transactionRef: 'TXN-UPI-99482710',
      uid: 'sample-customer-1',
      amount: '341.00',
      method: 'UPI',
      status: 'SUCCESS',
      verifiedServerSide: true,
    });

    await db.insert(invoices).values({
      invoiceNumber: 'MSM-INV-1001',
      invoiceType: 'ONLINE',
      referenceId: 'MSM-ORD-1001',
      customerName: 'Sourav Samanta',
      customerMobile: '+91 98312 65432',
      subtotal: '304.46',
      gstAmount: '36.54',
      discountAmount: '0.00',
      totalAmount: '341.00',
      paymentMethod: 'UPI',
    });

    await db.insert(deliveryAssignments).values({
      orderId: sampleOrder[0].id,
      orderNumber: 'MSM-ORD-1001',
      deliveryStaffId: 1,
      staffName: 'Bikash Das',
      staffMobile: '+91 98362 11904',
      areaName: 'Sasthitala',
      deliveryStatus: 'Out for Delivery',
    });

    // Seed a POS Sale
    const samplePos = await db.insert(posSales).values({
      invoiceNumber: 'MSM-POS-2001',
      customerName: 'malay Hazra',
      customerMobile: '+91 94321 77819',
      doctorName: 'Dr. Subrata Mukhopadhyay',
      subtotal: '386.60',
      discountAmount: '15.00',
      gstAmount: '46.40',
      totalAmount: '418.00',
      paymentMethod: 'CASH',
      billedBy: 'Riya Karmakar (POS-1)',
    }).returning();

    await db.insert(posSaleItems).values([
      {
        posSaleId: samplePos[0].id,
        productId: insertedProducts[3].id,
        productName: insertedProducts[3].name,
        batchNumber: insertedProducts[3].batchNumber,
        expiryDate: insertedProducts[3].expiryDate,
        hsnCode: insertedProducts[3].hsnCode,
        quantity: 2,
        mrp: insertedProducts[3].mrp,
        sellingPrice: insertedProducts[3].sellingPrice,
        gstPercent: 12,
        totalAmount: '416.00',
      },
    ]);

    // Seed a Sample Appointment
    await db.insert(appointments).values({
      appointmentNumber: 'MSM-APT-5001',
      uid: 'sample-customer-1',
      doctorId: insertedDoctors[0].id,
      doctorName: insertedDoctors[0].name,
      doctorSpecialization: insertedDoctors[0].specialization,
      appointmentDate: '2026-11-16',
      timeSlot: '10:30 AM',
      appointmentType: 'In-Clinic Consultation',
      patientName: 'Goutam Samanta',
      patientAge: 58,
      patientGender: 'Male',
      patientMobile: '+91 98312 65432',
      reason: 'Fasting Blood Sugar & Blood Pressure Review',
      consultationFee: '400.00',
      status: 'Confirmed',
      doctorNotes: 'Bring previous HbA1c report',
    });

    // Seed a Sample Prescription waiting for Pharmacist verification
    await db.insert(prescriptions).values({
      uid: 'sample-customer-1',
      customerName: 'Rituparna Paul',
      customerMobile: '+91 90518 33290',
      fileName: 'Rx_Augmentin_PanD_Nov2026.jpg',
      fileType: 'image/jpeg',
      fileDataUrl: prodImg,
      doctorName: 'Dr. Subrata Mukhopadhyay (WBMC-49182)',
      notes: 'Need 1 strip Augmentin 625 Duo and 1 strip Pan-D PR delivered to Baruipara.',
      status: 'Pending Review',
      linkedOrderNumber: '',
    });

    // Seed Notifications
    await db.insert(notifications).values([
      {
        uid: 'ALL',
        title: 'Prescription Awaiting Pharmacist Verification',
        message: 'Customer Rituparna Paul uploaded Rx_Augmentin_PanD_Nov2026.jpg for Schedule H verification.',
        type: 'PRESCRIPTION',
        isRead: false,
      },
      {
        uid: 'ALL',
        title: 'Low Stock Alert: Accu-Chek Instant Glucometer',
        message: 'Available stock (9 units) is below minimum stock threshold (12 units).',
        type: 'STOCK_ALERT',
        isRead: false,
      },
      {
        uid: 'ALL',
        title: 'Near Expiry Batch Alert: Digene Gel (Batch DIG-1182)',
        message: 'Batch DIG-1182 expires on 2026-12-20. Prioritize FEFO dispensing or return to supplier.',
        type: 'EXPIRY_ALERT',
        isRead: false,
      },
    ]);

    isSeeded = true;
  } catch (error) {
    console.error('Error seeding initial pharmacy database:', error);
    throw new Error('Failed to initialize pharmacy database seed.', { cause: error });
  }
}

export const AUTHORIZED_ADMIN_EMAILS = [
  'tanmoydari4@gmail.com',
  'admin@mashitalamedizone.in',
];

export const AUTHORIZED_ADMIN_CREDENTIALS = [
  {
    adminId: 'MSM-ADMIN-01',
    email: 'tanmoydari4@gmail.com',
    password: 'Admin@711405',
    fullName: 'Tanmoy Dari (Super Admin 1)',
  },
  {
    adminId: 'MSM-ADMIN-02',
    email: 'admin@mashitalamedizone.in',
    password: 'Shitala@2026',
    fullName: 'Ma Shitala Medizone (Super Admin 2)',
  },
];

export function isAuthorizedAdmin(emailOrId?: string | null): boolean {
  if (!emailOrId) return false;
  const normalized = emailOrId.trim().toLowerCase();
  return (
    AUTHORIZED_ADMIN_EMAILS.includes(normalized) ||
    AUTHORIZED_ADMIN_CREDENTIALS.some(
      (c) =>
        c.adminId.toLowerCase() === normalized ||
        c.email.toLowerCase() === normalized
    )
  );
}

export async function getOrCreateProfile(uid: string, email: string, fullName?: string, mobile?: string) {
  try {
    const normalizedEmail = (email || '').trim().toLowerCase();
    const isSuperAdmin = isAuthorizedAdmin(normalizedEmail);
    const assignedRole = isSuperAdmin ? 'SUPER_ADMIN' : 'CUSTOMER';

    const existing = await db.select().from(profiles).where(eq(profiles.uid, uid));
    if (existing.length > 0) {
      // Ensure non-authorized accounts never retain SUPER_ADMIN
      if (!isSuperAdmin && existing[0].role !== 'CUSTOMER') {
        const downgraded = await db
          .update(profiles)
          .set({ role: 'CUSTOMER' })
          .where(eq(profiles.uid, uid))
          .returning();
        return downgraded[0];
      }
      if (isSuperAdmin && existing[0].role === 'CUSTOMER') {
        const upgraded = await db
          .update(profiles)
          .set({ role: 'SUPER_ADMIN' })
          .where(eq(profiles.uid, uid))
          .returning();
        return upgraded[0];
      }
      return existing[0];
    }

    const inserted = await db
      .insert(profiles)
      .values({
        uid,
        email: normalizedEmail || email,
        fullName: fullName || email.split('@')[0] || 'Valued Customer',
        mobile: mobile || '+91 98300 00000',
        role: assignedRole,
        status: 'ACTIVE',
      })
      .onConflictDoUpdate({
        target: profiles.uid,
        set: { email },
      })
      .returning();

    await db
      .insert(customers)
      .values({
        uid,
        fullName: inserted[0].fullName,
        mobile: inserted[0].mobile || '+91 98300 00000',
        email,
        loyaltyPoints: 50,
      })
      .onConflictDoUpdate({
        target: customers.uid,
        set: { email },
      });

    return inserted[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateProfile:', error);
    throw new Error('Failed to load or create user profile.', { cause: error });
  }
}

export async function getBootstrapData(uid?: string) {
  try {
    await ensureSeeded();

    const [
      settingsList,
      categoryList,
      productList,
      batchList,
      movementList,
      supplierList,
      purchaseList,
      purchaseItemList,
      areaList,
      pincodeList,
      ruleList,
      dStaffList,
      dAssignList,
      doctorList,
      scheduleList,
      slotList,
      appointmentList,
      couponList,
      orderList,
      orderItemList,
      paymentList,
      invoiceList,
      prescriptionList,
      posSaleList,
      posItemList,
      staffList,
      notificationList,
      auditList,
      customerList,
    ] = await Promise.all([
      db.select().from(storeSettings),
      db.select().from(categories),
      db.select().from(products).orderBy(desc(products.id)),
      db.select().from(medicineBatches).orderBy(desc(medicineBatches.id)),
      db.select().from(inventoryMovements).orderBy(desc(inventoryMovements.id)),
      db.select().from(suppliers).orderBy(desc(suppliers.id)),
      db.select().from(purchases).orderBy(desc(purchases.id)),
      db.select().from(purchaseItems),
      db.select().from(deliveryAreas),
      db.select().from(deliveryPincodes),
      db.select().from(deliveryRules),
      db.select().from(deliveryStaff),
      db.select().from(deliveryAssignments).orderBy(desc(deliveryAssignments.id)),
      db.select().from(doctors),
      db.select().from(doctorSchedules),
      db.select().from(doctorTimeSlots),
      db.select().from(appointments).orderBy(desc(appointments.id)),
      db.select().from(coupons),
      db.select().from(orders).orderBy(desc(orders.id)),
      db.select().from(orderItems),
      db.select().from(payments).orderBy(desc(payments.id)),
      db.select().from(invoices).orderBy(desc(invoices.id)),
      db.select().from(prescriptions).orderBy(desc(prescriptions.id)),
      db.select().from(posSales).orderBy(desc(posSales.id)),
      db.select().from(posSaleItems),
      db.select().from(staff),
      db.select().from(notifications).orderBy(desc(notifications.id)),
      db.select().from(auditLogs).orderBy(desc(auditLogs.id)),
      db.select().from(customers),
    ]);

    const userAddresses = uid
      ? await db.select().from(addresses).where(eq(addresses.uid, uid))
      : [];

    const userRolesList = await db.select().from(userRoles);

    return {
      storeSettings: settingsList[0] || null,
      categories: categoryList,
      products: productList,
      batches: batchList,
      inventoryMovements: movementList,
      suppliers: supplierList,
      purchases: purchaseList.map((pur) => ({
        ...pur,
        items: purchaseItemList.filter((i) => i.purchaseId === pur.id),
      })),
      deliveryAreas: areaList,
      deliveryPincodes: pincodeList,
      deliveryRules: ruleList,
      deliveryStaff: dStaffList,
      deliveryAssignments: dAssignList,
      doctors: doctorList,
      doctorSchedules: scheduleList,
      doctorTimeSlots: slotList,
      appointments: appointmentList,
      coupons: couponList,
      orders: orderList.map((ord) => ({
        ...ord,
        items: orderItemList.filter((i) => i.orderId === ord.id),
      })),
      payments: paymentList,
      invoices: invoiceList,
      prescriptions: prescriptionList,
      posSales: posSaleList.map((ps) => ({
        ...ps,
        items: posItemList.filter((i) => i.posSaleId === ps.id),
      })),
      staff: staffList,
      notifications: notificationList,
      auditLogs: auditList,
      customers: customerList,
      addresses: userAddresses,
      userRoles: userRolesList,
    };
  } catch (error) {
    console.error('Database query failed in getBootstrapData:', error);
    throw new Error('Failed to fetch pharmacy platform data.', { cause: error });
  }
}

export async function verifyDeliveryPincodeAndArea(pincode: string, areaName?: string, orderSubtotal = 0) {
  try {
    await ensureSeeded();
    const areas = await db.select().from(deliveryAreas).where(eq(deliveryAreas.pincode, pincode.trim()));
    const pinRecord = await db.select().from(deliveryPincodes).where(eq(deliveryPincodes.pincode, pincode.trim()));

    if (areas.length === 0 && pinRecord.length === 0) {
      return {
        serviceable: false,
        pincode,
        matchedAreas: [],
        selectedArea: null,
        isFreeDelivery: false,
        deliveryCharge: 0,
        minOrderForFree: 0,
        estimatedTime: 'Not Serviceable',
        message: `Sorry, home delivery is currently not available for PIN Code ${pincode}. Please visit our Domjur store or select a Howrah PIN (711405, 711409, 711411, 711302).`,
      };
    }

    const selectedArea =
      (areaName ? areas.find((a) => a.areaName.toLowerCase() === areaName.toLowerCase()) : areas[0]) ||
      areas[0] ||
      null;

    if (selectedArea) {
      if (!selectedArea.isServiceable) {
        return {
          serviceable: false,
          pincode,
          matchedAreas: areas,
          selectedArea,
          isFreeDelivery: false,
          deliveryCharge: 0,
          minOrderForFree: 0,
          estimatedTime: 'Temporarily Paused',
          message: `Delivery in ${selectedArea.areaName} (${pincode}) is temporarily paused.`,
        };
      }

      const minForFree = Number(selectedArea.minOrderForFreeDelivery || 0);
      const baseCharge = Number(selectedArea.deliveryCharge || 0);
      const isFree =
        selectedArea.alwaysFreeDelivery ||
        baseCharge === 0 ||
        (minForFree > 0 && orderSubtotal >= minForFree);

      const finalCharge = isFree ? 0 : baseCharge;
      const message = isFree
        ? `Congratulations! Free Home Delivery Available in Your Area (${selectedArea.areaName} - ${pincode}).`
        : minForFree > 0
        ? `Delivery Available in ${selectedArea.areaName}. Delivery Charge: ₹${finalCharge} (Free on orders above ₹${minForFree}).`
        : `Delivery Available in ${selectedArea.areaName}. Delivery Charge: ₹${finalCharge}.`;

      return {
        serviceable: true,
        pincode,
        matchedAreas: areas,
        selectedArea,
        isFreeDelivery: isFree,
        deliveryCharge: finalCharge,
        minOrderForFree: minForFree,
        estimatedTime: selectedArea.estimatedTime,
        message,
      };
    }

    const pr = pinRecord[0];
    const minFree = Number(pr.freeAboveAmount || 499);
    const baseCharge = Number(pr.defaultDeliveryCharge || 40);
    const isFree = baseCharge === 0 || (minFree > 0 && orderSubtotal >= minFree);
    const finalCharge = isFree ? 0 : baseCharge;

    return {
      serviceable: pr.isServiceable,
      pincode,
      matchedAreas: areas,
      selectedArea: null,
      isFreeDelivery: isFree,
      deliveryCharge: finalCharge,
      minOrderForFree: minFree,
      estimatedTime: '60 - 90 mins',
      message: isFree
        ? `Congratulations! Free Home Delivery Available in Your Area (${pr.district} - ${pincode}).`
        : `Delivery Available. Delivery Charge: ₹${finalCharge} (Free above ₹${minFree}).`,
    };
  } catch (error) {
    console.error('Database query failed in verifyDeliveryPincodeAndArea:', error);
    throw new Error('Failed to calculate delivery eligibility.', { cause: error });
  }
}

export {
  db,
  profiles,
  userRoles,
  staff,
  categories,
  products,
  medicineBatches,
  inventoryMovements,
  suppliers,
  purchases,
  purchaseItems,
  customers,
  addresses,
  coupons,
  orders,
  orderItems,
  payments,
  invoices,
  prescriptions,
  doctors,
  doctorSchedules,
  doctorTimeSlots,
  appointments,
  deliveryAreas,
  deliveryPincodes,
  deliveryRules,
  deliveryStaff,
  deliveryAssignments,
  posSales,
  posSaleItems,
  notifications,
  storeSettings,
  auditLogs,
  eq,
  desc,
  and,
};
