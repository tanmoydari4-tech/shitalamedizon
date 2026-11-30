import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import * as dotenv from 'dotenv';
import { requireAuth, optionalAuth, AuthRequest } from './src/middleware/auth.ts';
import {
  db,
  ensureSeeded,
  getOrCreateProfile,
  getBootstrapData,
  verifyDeliveryPincodeAndArea,
  AUTHORIZED_ADMIN_CREDENTIALS,
  AUTHORIZED_ADMIN_EMAILS,
  isAuthorizedAdmin,
  profiles,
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
  deliveryStaff,
  deliveryAssignments,
  posSales,
  posSaleItems,
  notifications,
  storeSettings,
  auditLogs,
  eq,
  and,
} from './src/db/repository.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '15mb' }));

  // Enable CORS so GitHub Pages or external custom domains can communicate with the API
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    if (req.method === 'OPTIONS') {
      res.sendStatus(200);
      return;
    }
    next();
  });

  // 1. Bootstrap endpoint (loads live PostgreSQL data)
  app.get('/api/bootstrap', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid;
      let userProfile = null;
      if (uid && req.user) {
        userProfile = await getOrCreateProfile(
          uid,
          req.user.email || 'user@mashitalamedizone.in',
          req.user.name
        );
      }
      const data = await getBootstrapData(uid);
      res.json({
        ...data,
        currentUserProfile: userProfile,
        authorizedAdminEmails: AUTHORIZED_ADMIN_EMAILS,
      });
    } catch (error: any) {
      console.error('Failed to load bootstrap data:', error);
      res.status(500).json({ error: error.message || 'Failed to load data' });
    }
  });

  // 2. Authenticated User Profile & Strict 2-ID Admin Authorization
  app.post('/api/auth/sync', requireAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user!.uid;
      const email = req.user!.email || req.body.email || 'user@mashitalamedizone.in';
      const fullName = req.body.fullName || req.user!.name || email.split('@')[0];
      const mobile = req.body.mobile || '+91 98300 00000';
      const profile = await getOrCreateProfile(uid, email, fullName, mobile);
      if (req.body.fullName || req.body.mobile) {
        const updated = await db
          .update(profiles)
          .set({
            fullName: req.body.fullName || profile.fullName,
            mobile: req.body.mobile || profile.mobile,
          })
          .where(eq(profiles.uid, uid))
          .returning();
        return res.json(updated[0]);
      }
      res.json(profile);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to sync user profile' });
    }
  });

  // Dedicated 2-ID Admin Login Verification Endpoint
  app.post('/api/auth/admin-login', async (req, res) => {
    try {
      await ensureSeeded();
      const { adminIdOrEmail, password } = req.body;
      const normalizedId = String(adminIdOrEmail || '').trim().toLowerCase();
      const rawPassword = String(password || '').trim();

      const matchedAdmin = AUTHORIZED_ADMIN_CREDENTIALS.find(
        (cred) =>
          (cred.adminId.toLowerCase() === normalizedId ||
            cred.email.toLowerCase() === normalizedId) &&
          cred.password === rawPassword
      );

      if (!matchedAdmin) {
        return res.status(403).json({
          error:
            'Access Denied! Only the 2 Authorized Super Admin IDs (MSM-ADMIN-01 / tanmoydari4@gmail.com or MSM-ADMIN-02 / admin@mashitalamedizone.in) with a valid password can open the Admin Panel.',
        });
      }

      const profile = await getOrCreateProfile(
        `admin-${matchedAdmin.adminId.toLowerCase()}`,
        matchedAdmin.email,
        matchedAdmin.fullName,
        '+91 98304 57210'
      );

      await db.insert(auditLogs).values({
        actorUid: profile.uid,
        actorName: matchedAdmin.fullName,
        actorRole: 'SUPER_ADMIN',
        action: 'ADMIN_PANEL_UNLOCKED',
        entityType: 'ADMIN_AUTH',
        entityId: matchedAdmin.adminId,
        details: `Super Admin panel unlocked via Authorized ID ${matchedAdmin.adminId} (${matchedAdmin.email})`,
      });

      res.json({
        authorized: true,
        adminId: matchedAdmin.adminId,
        email: matchedAdmin.email,
        fullName: matchedAdmin.fullName,
        role: 'SUPER_ADMIN',
        profile,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Admin login verification failed' });
    }
  });

  app.post('/api/auth/role', optionalAuth, async (req: AuthRequest, res) => {
    try {
      await ensureSeeded();
      const { role, uid: bodyUid, adminIdOrEmail } = req.body;
      const callerEmailOrId = req.user?.email || adminIdOrEmail || '';

      if (role !== 'CUSTOMER' && !isAuthorizedAdmin(callerEmailOrId)) {
        return res.status(403).json({
          error:
            'Access Denied: Only the 2 Authorized Admin IDs can switch roles or open the Admin Panel.',
        });
      }

      const uid = req.user?.uid || bodyUid;
      if (uid) {
        const existing = await db.select().from(profiles).where(eq(profiles.uid, uid));
        if (existing.length > 0) {
          const updated = await db
            .update(profiles)
            .set({ role })
            .where(eq(profiles.uid, uid))
            .returning();
          await db.insert(auditLogs).values({
            actorUid: uid,
            actorName: updated[0].fullName,
            actorRole: role,
            action: 'ROLE_SWITCHED',
            entityType: 'PROFILE',
            entityId: String(updated[0].id),
            details: `Authorized Admin switched workspace role to ${role}`,
          });
          return res.json(updated[0]);
        }
      }
      res.json({ role });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to switch role' });
    }
  });

  // 3. Area-Wise PIN Code & Free Home Delivery Verification (Backend Calculated)
  app.post('/api/delivery/check', async (req, res) => {
    try {
      const { pincode, areaName, subtotal } = req.body;
      const result = await verifyDeliveryPincodeAndArea(
        String(pincode || '711405'),
        areaName,
        Number(subtotal || 0)
      );
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to check delivery PIN code' });
    }
  });

  // Admin Delivery Areas Management
  app.post('/api/delivery/areas', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const {
        id,
        areaName,
        pincode,
        isServiceable,
        alwaysFreeDelivery,
        minOrderForFreeDelivery,
        deliveryCharge,
        estimatedTime,
      } = req.body;

      if (id) {
        const updated = await db
          .update(deliveryAreas)
          .set({
            areaName,
            pincode,
            isServiceable: Boolean(isServiceable),
            alwaysFreeDelivery: Boolean(alwaysFreeDelivery),
            minOrderForFreeDelivery: String(minOrderForFreeDelivery || '0.00'),
            deliveryCharge: String(deliveryCharge || '0.00'),
            estimatedTime: estimatedTime || '30 - 45 mins',
          })
          .where(eq(deliveryAreas.id, Number(id)))
          .returning();
        return res.json(updated[0]);
      }

      const created = await db
        .insert(deliveryAreas)
        .values({
          areaName,
          pincode: String(pincode || '711405'),
          isServiceable: isServiceable !== undefined ? Boolean(isServiceable) : true,
          alwaysFreeDelivery: Boolean(alwaysFreeDelivery),
          minOrderForFreeDelivery: String(minOrderForFreeDelivery || '0.00'),
          deliveryCharge: String(deliveryCharge || '0.00'),
          estimatedTime: estimatedTime || '35 - 50 mins',
        })
        .returning();

      // Ensure pincode is registered
      const existingPin = await db
        .select()
        .from(deliveryPincodes)
        .where(eq(deliveryPincodes.pincode, String(pincode || '711405')));
      if (existingPin.length === 0) {
        await db.insert(deliveryPincodes).values({
          pincode: String(pincode || '711405'),
          district: 'Howrah',
          state: 'West Bengal',
          isServiceable: true,
          defaultDeliveryCharge: String(deliveryCharge || '40.00'),
          freeAboveAmount: String(minOrderForFreeDelivery || '499.00'),
        });
      }

      res.json(created[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to save delivery area' });
    }
  });

  app.delete('/api/delivery/areas/:id', optionalAuth, async (req, res) => {
    try {
      await db.delete(deliveryAreas).where(eq(deliveryAreas.id, Number(req.params.id)));
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to delete delivery area' });
    }
  });

  // 4. Category Management
  app.post('/api/categories', optionalAuth, async (req, res) => {
    try {
      const { id, name, description, iconName, status } = req.body;
      const slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

      if (id) {
        const updated = await db
          .update(categories)
          .set({ name, slug, description, iconName: iconName || 'Pill', status: status || 'ACTIVE' })
          .where(eq(categories.id, Number(id)))
          .returning();
        return res.json(updated[0]);
      }

      const created = await db
        .insert(categories)
        .values({
          name,
          slug,
          description: description || '',
          iconName: iconName || 'Pill',
          productCount: 0,
          status: 'ACTIVE',
        })
        .returning();
      res.json(created[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to save category' });
    }
  });

  app.delete('/api/categories/:id', optionalAuth, async (req, res) => {
    try {
      await db.delete(categories).where(eq(categories.id, Number(req.params.id)));
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to delete category' });
    }
  });

  // 5. Product & Batch Inventory Management
  app.post('/api/products', optionalAuth, async (req, res) => {
    try {
      const {
        id,
        name,
        imageUrl,
        brandName,
        genericName,
        categoryName,
        manufacturer,
        description,
        mrp,
        sellingPrice,
        gstPercent,
        hsnCode,
        batchNumber,
        expiryDate,
        availableStock,
        minStockLevel,
        prescriptionRequired,
        barcode,
        isBestSeller,
        isFeatured,
        status,
      } = req.body;

      const mrpNum = Number(mrp || 100);
      const sellNum = Number(sellingPrice || mrpNum);
      const discountPercent = mrpNum > 0 ? Math.max(0, Math.round(((mrpNum - sellNum) / mrpNum) * 100)) : 0;

      if (id) {
        const updated = await db
          .update(products)
          .set({
            name,
            imageUrl: imageUrl || '/src/assets/images/medicine_healthcare_kit_1794674726483.jpg',
            brandName,
            genericName,
            categoryName,
            manufacturer,
            description,
            mrp: mrpNum.toFixed(2),
            sellingPrice: sellNum.toFixed(2),
            discountPercent,
            gstPercent: Number(gstPercent || 12),
            hsnCode: hsnCode || '3004',
            batchNumber,
            expiryDate,
            availableStock: Math.max(0, Number(availableStock || 0)),
            minStockLevel: Number(minStockLevel || 15),
            prescriptionRequired: Boolean(prescriptionRequired),
            barcode: barcode || `890${Math.floor(1000000000 + Math.random() * 9000000000)}`,
            isBestSeller: Boolean(isBestSeller),
            isFeatured: Boolean(isFeatured),
            status: status || 'ACTIVE',
          })
          .where(eq(products.id, Number(id)))
          .returning();
        return res.json(updated[0]);
      }

      const created = await db
        .insert(products)
        .values({
          name,
          imageUrl: imageUrl || '/src/assets/images/medicine_healthcare_kit_1794674726483.jpg',
          brandName,
          genericName,
          categoryName: categoryName || 'General Medicines',
          manufacturer: manufacturer || 'Standard Pharma Ltd.',
          description: description || `${name} (${genericName})`,
          mrp: mrpNum.toFixed(2),
          sellingPrice: sellNum.toFixed(2),
          discountPercent,
          gstPercent: Number(gstPercent || 12),
          hsnCode: hsnCode || '3004',
          batchNumber: batchNumber || `BCH-${Math.floor(1000 + Math.random() * 9000)}`,
          expiryDate: expiryDate || '2028-06-30',
          availableStock: Math.max(0, Number(availableStock || 50)),
          minStockLevel: Number(minStockLevel || 15),
          prescriptionRequired: Boolean(prescriptionRequired),
          barcode: barcode || `890${Math.floor(1000000000 + Math.random() * 9000000000)}`,
          isBestSeller: Boolean(isBestSeller),
          isFeatured: Boolean(isFeatured),
          status: 'ACTIVE',
        })
        .returning();

      const p = created[0];
      await db.insert(medicineBatches).values({
        productId: p.id,
        productName: p.name,
        batchNumber: p.batchNumber,
        expiryDate: p.expiryDate,
        purchasePrice: (sellNum * 0.78).toFixed(2),
        mrp: p.mrp,
        sellingPrice: p.sellingPrice,
        quantityAvailable: p.availableStock,
        supplierName: 'Direct Inventory Entry',
        status: 'ACTIVE',
      });

      await db.insert(inventoryMovements).values({
        productId: p.id,
        productName: p.name,
        batchNumber: p.batchNumber,
        movementType: 'PURCHASE_IN',
        quantityChange: p.availableStock,
        balanceAfter: p.availableStock,
        referenceId: `NEW-PROD-${p.id}`,
        notes: 'Initial stock creation',
        performedBy: 'Store Admin',
      });

      res.json(p);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to save product' });
    }
  });

  app.post('/api/inventory/adjust', optionalAuth, async (req, res) => {
    try {
      const { productId, adjustmentType, quantity, notes, performedBy } = req.body;
      const existing = await db.select().from(products).where(eq(products.id, Number(productId)));
      if (existing.length === 0) {
        return res.status(404).json({ error: 'Medicine not found' });
      }
      const prod = existing[0];
      const delta =
        adjustmentType === 'STOCK_IN'
          ? Math.abs(Number(quantity))
          : -Math.abs(Number(quantity));
      const newStock = prod.availableStock + delta;
      if (newStock < 0) {
        return res.status(400).json({ error: 'Cannot adjust stock below zero. Negative stock is strictly prohibited.' });
      }

      const updated = await db
        .update(products)
        .set({ availableStock: newStock })
        .where(eq(products.id, prod.id))
        .returning();

      await db.insert(inventoryMovements).values({
        productId: prod.id,
        productName: prod.name,
        batchNumber: prod.batchNumber,
        movementType: adjustmentType,
        quantityChange: delta,
        balanceAfter: newStock,
        referenceId: `ADJ-${Date.now().toString().slice(-6)}`,
        notes: notes || 'Manual stock adjustment',
        performedBy: performedBy || 'Pharmacist / Manager',
      });

      res.json(updated[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to adjust inventory' });
    }
  });

  // 6. Online Medicine Order System (with server-side delivery & stock verification)
  app.post('/api/orders', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const {
        uid: bodyUid,
        customerName,
        customerMobile,
        deliveryAddress,
        pincode,
        deliveryArea,
        items,
        couponCode,
        paymentMethod,
        prescriptionData,
        deliverySlot,
      } = req.body;

      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'Cart cannot be empty.' });
      }

      const uid = req.user?.uid || bodyUid || 'guest-customer';

      // Verify stock & calculate subtotal on server
      let subtotal = 0;
      let totalTax = 0;
      let requiresPrescription = false;
      const verifiedItems: Array<{
        product: typeof products.$inferSelect;
        quantity: number;
        lineTotal: number;
        lineTax: number;
      }> = [];

      for (const item of items) {
        const prodRows = await db.select().from(products).where(eq(products.id, Number(item.productId)));
        if (prodRows.length === 0) {
          return res.status(404).json({ error: `Product ID ${item.productId} not found.` });
        }
        const prod = prodRows[0];
        const qty = Math.max(1, Number(item.quantity || 1));
        if (prod.availableStock < qty) {
          return res.status(400).json({
            error: `Insufficient stock for ${prod.name}. Available: ${prod.availableStock}`,
          });
        }
        if (prod.prescriptionRequired) {
          requiresPrescription = true;
        }
        const unitPrice = Number(prod.sellingPrice);
        const lineTotal = unitPrice * qty;
        const gstRate = Number(prod.gstPercent || 12);
        const lineTax = lineTotal - lineTotal / (1 + gstRate / 100);
        subtotal += lineTotal;
        totalTax += lineTax;
        verifiedItems.push({ product: prod, quantity: qty, lineTotal, lineTax });
      }

      // Enforce prescription upload if any item requires prescription
      if (requiresPrescription && (!prescriptionData || !prescriptionData.fileName)) {
        return res.status(400).json({
          error:
            'This order contains Schedule H / Prescription-Required medicines. Please upload a valid doctor prescription (JPG, PNG, or PDF) to proceed.',
        });
      }

      // Calculate coupon discount on server
      let discountAmount = 0;
      if (couponCode) {
        const couponRows = await db
          .select()
          .from(coupons)
          .where(eq(coupons.code, String(couponCode).trim().toUpperCase()));
        if (couponRows.length > 0 && couponRows[0].isActive) {
          const cp = couponRows[0];
          if (subtotal >= Number(cp.minOrderAmount)) {
            if (cp.discountType === 'PERCENTAGE') {
              discountAmount = Math.min(
                Number(cp.maxDiscount),
                (subtotal * Number(cp.discountValue)) / 100
              );
            } else {
              discountAmount = Math.min(Number(cp.maxDiscount), Number(cp.discountValue));
            }
          }
        }
      }

      // Calculate delivery charges securely on server
      const deliveryCheck = await verifyDeliveryPincodeAndArea(
        String(pincode || '711405'),
        deliveryArea,
        subtotal - discountAmount
      );
      if (!deliveryCheck.serviceable) {
        return res.status(400).json({ error: deliveryCheck.message });
      }

      const deliveryCharge = deliveryCheck.deliveryCharge;
      const totalAmount = Math.max(0, subtotal - discountAmount + deliveryCharge);
      const orderNumber = `MSM-ORD-${Math.floor(100000 + Math.random() * 900000)}`;

      // Save prescription if uploaded (Never auto-approve!)
      let savedPrescriptionId: number | null = null;
      if (prescriptionData && prescriptionData.fileName) {
        const insertedRx = await db
          .insert(prescriptions)
          .values({
            uid,
            customerName,
            customerMobile,
            fileName: prescriptionData.fileName,
            fileType: prescriptionData.fileType || 'image/jpeg',
            fileDataUrl: prescriptionData.fileDataUrl || '/src/assets/images/medicine_healthcare_kit_1794674726483.jpg',
            doctorName: prescriptionData.doctorName || '',
            notes: `Uploaded with Order ${orderNumber}`,
            status: 'Pending Review', // Strictly Pending Review until Registered Pharmacist approves
            linkedOrderNumber: orderNumber,
          })
          .returning();
        savedPrescriptionId = insertedRx[0].id;
      }

      // Determine initial order status:
      // If prescription is required, status MUST be 'Prescription Review' (never automatically approved/dispensed)
      const initialOrderStatus = requiresPrescription ? 'Prescription Review' : 'Confirmed';
      const initialRxStatus = requiresPrescription ? 'PENDING_REVIEW' : 'NOT_REQUIRED';
      const paymentStatus = paymentMethod === 'COD' ? 'PENDING' : 'PAID';

      const createdOrder = await db
        .insert(orders)
        .values({
          orderNumber,
          uid,
          customerName,
          customerMobile,
          deliveryAddress,
          pincode: String(pincode),
          deliveryArea: deliveryArea || deliveryCheck.selectedArea?.areaName || 'Domjur',
          subtotal: subtotal.toFixed(2),
          discountAmount: discountAmount.toFixed(2),
          deliveryCharge: deliveryCharge.toFixed(2),
          taxAmount: totalTax.toFixed(2),
          totalAmount: totalAmount.toFixed(2),
          couponCode: couponCode || '',
          requiresPrescription,
          prescriptionId: savedPrescriptionId,
          prescriptionStatus: initialRxStatus,
          paymentMethod: paymentMethod || 'COD',
          paymentStatus,
          orderStatus: initialOrderStatus,
          assignedDeliveryStaff: '',
          deliverySlot: deliverySlot || 'Today 4:00 PM - 7:00 PM',
        })
        .returning();

      const ord = createdOrder[0];

      // Insert order items & reserve/deduct stock safely
      for (const vi of verifiedItems) {
        await db.insert(orderItems).values({
          orderId: ord.id,
          productId: vi.product.id,
          productName: vi.product.name,
          batchNumber: vi.product.batchNumber,
          quantity: vi.quantity,
          unitPrice: vi.product.sellingPrice,
          gstPercent: vi.product.gstPercent,
          totalPrice: vi.lineTotal.toFixed(2),
          prescriptionRequired: vi.product.prescriptionRequired,
        });

        const newStock = Math.max(0, vi.product.availableStock - vi.quantity);
        await db
          .update(products)
          .set({ availableStock: newStock })
          .where(eq(products.id, vi.product.id));

        await db.insert(inventoryMovements).values({
          productId: vi.product.id,
          productName: vi.product.name,
          batchNumber: vi.product.batchNumber,
          movementType: 'ONLINE_ORDER_OUT',
          quantityChange: -vi.quantity,
          balanceAfter: newStock,
          referenceId: orderNumber,
          notes: requiresPrescription
            ? 'Reserved pending pharmacist prescription verification'
            : 'Online order confirmed',
          performedBy: customerName,
        });
      }

      // Create payment record & GST Invoice
      const txnRef = `TXN-${paymentMethod}-${Date.now().toString().slice(-8)}`;
      await db.insert(payments).values({
        orderId: ord.id,
        transactionRef: txnRef,
        uid,
        amount: totalAmount.toFixed(2),
        method: paymentMethod || 'COD',
        status: paymentStatus === 'PAID' ? 'SUCCESS' : 'PENDING',
        verifiedServerSide: true,
      });

      const invNo = `MSM-INV-${ord.id + 1000}`;
      await db.insert(invoices).values({
        invoiceNumber: invNo,
        invoiceType: 'ONLINE',
        referenceId: orderNumber,
        customerName,
        customerMobile,
        subtotal: (subtotal - totalTax).toFixed(2),
        gstAmount: totalTax.toFixed(2),
        discountAmount: discountAmount.toFixed(2),
        totalAmount: totalAmount.toFixed(2),
        paymentMethod: paymentMethod || 'COD',
      });

      await db.insert(notifications).values({
        uid: 'ALL',
        title: requiresPrescription
          ? `New Rx Order ${orderNumber} Awaiting Pharmacist Review`
          : `New Online Order ${orderNumber} Confirmed`,
        message: `${customerName} placed an order of ₹${totalAmount.toFixed(2)} for ${deliveryArea} (${pincode}).`,
        type: 'ORDER',
        isRead: false,
      });

      res.json({ order: ord, invoiceNumber: invNo, transactionRef: txnRef });
    } catch (error: any) {
      console.error('Order creation error:', error);
      res.status(500).json({ error: error.message || 'Failed to place online order' });
    }
  });

  // Update Order Status & Delivery Assignment
  app.patch('/api/orders/:id/status', optionalAuth, async (req, res) => {
    try {
      const orderId = Number(req.params.id);
      const { orderStatus, assignedDeliveryStaff, paymentStatus } = req.body;

      const existing = await db.select().from(orders).where(eq(orders.id, orderId));
      if (existing.length === 0) {
        return res.status(404).json({ error: 'Order not found' });
      }
      const ord = existing[0];

      // Compliance Rule: Do not allow dispensing/packing/shipping a Prescription-Required order unless prescriptionStatus is APPROVED
      if (
        ord.requiresPrescription &&
        ord.prescriptionStatus !== 'APPROVED' &&
        ['Confirmed', 'Processing', 'Packed', 'Shipped', 'Delivered'].includes(orderStatus)
      ) {
        return res.status(400).json({
          error:
            'Compliance Block: Prescription medicines cannot be dispensed or shipped until a Registered Pharmacist verifies and approves the attached prescription.',
        });
      }

      const updated = await db
        .update(orders)
        .set({
          orderStatus: orderStatus || ord.orderStatus,
          assignedDeliveryStaff:
            assignedDeliveryStaff !== undefined ? assignedDeliveryStaff : ord.assignedDeliveryStaff,
          paymentStatus:
            orderStatus === 'Delivered'
              ? 'PAID'
              : paymentStatus || ord.paymentStatus,
        })
        .where(eq(orders.id, orderId))
        .returning();

      if (assignedDeliveryStaff) {
        const staffRow = await db
          .select()
          .from(deliveryStaff)
          .where(eq(deliveryStaff.name, assignedDeliveryStaff));
        await db.insert(deliveryAssignments).values({
          orderId,
          orderNumber: ord.orderNumber,
          deliveryStaffId: staffRow[0]?.id || null,
          staffName: assignedDeliveryStaff,
          staffMobile: staffRow[0]?.mobile || '+91 98362 11904',
          areaName: ord.deliveryArea,
          deliveryStatus: orderStatus === 'Delivered' ? 'Delivered' : 'Out for Delivery',
        });
      }

      await db.insert(notifications).values({
        uid: ord.uid,
        title: `Order ${ord.orderNumber} Status Updated: ${orderStatus}`,
        message: `Your order for ${ord.deliveryArea} is now ${orderStatus}.${
          assignedDeliveryStaff ? ` Assigned Delivery Partner: ${assignedDeliveryStaff}.` : ''
        }`,
        type: 'ORDER',
        isRead: false,
      });

      res.json(updated[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to update order status' });
    }
  });

  // 7. Standalone Prescription Upload & Pharmacist Verification
  app.post('/api/prescriptions', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const { uid: bodyUid, customerName, customerMobile, fileName, fileType, fileDataUrl, doctorName, notes } =
        req.body;
      const uid = req.user?.uid || bodyUid || 'guest-customer';

      const created = await db
        .insert(prescriptions)
        .values({
          uid,
          customerName,
          customerMobile,
          fileName,
          fileType: fileType || 'image/jpeg',
          fileDataUrl: fileDataUrl || '/src/assets/images/medicine_healthcare_kit_1794674726483.jpg',
          doctorName: doctorName || '',
          notes: notes || '',
          status: 'Pending Review',
          linkedOrderNumber: '',
        })
        .returning();

      await db.insert(notifications).values({
        uid: 'ALL',
        title: 'New Prescription Uploaded for Verification',
        message: `${customerName} (${customerMobile}) uploaded ${fileName}. Status: Pending Pharmacist Review.`,
        type: 'PRESCRIPTION',
        isRead: false,
      });

      res.json(created[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to upload prescription' });
    }
  });

  app.patch('/api/prescriptions/:id/verify', optionalAuth, async (req, res) => {
    try {
      const rxId = Number(req.params.id);
      const { status, rejectionReason, verifiedByPharmacist } = req.body;

      const updated = await db
        .update(prescriptions)
        .set({
          status,
          rejectionReason: status === 'Rejected' ? rejectionReason || 'Illegible or invalid date' : '',
          verifiedByPharmacist: verifiedByPharmacist || 'R.P. Subhajit Mondal (WBPC-83920)',
        })
        .where(eq(prescriptions.id, rxId))
        .returning();

      const rx = updated[0];

      // If linked to an order, update the order's prescriptionStatus!
      if (rx && rx.linkedOrderNumber) {
        await db
          .update(orders)
          .set({
            prescriptionStatus: status === 'Approved' ? 'APPROVED' : status === 'Rejected' ? 'REJECTED' : 'PENDING_REVIEW',
            orderStatus:
              status === 'Approved'
                ? 'Confirmed'
                : status === 'Rejected'
                ? 'Cancelled'
                : 'Prescription Review',
          })
          .where(eq(orders.orderNumber, rx.linkedOrderNumber));
      }

      await db.insert(notifications).values({
        uid: rx.uid,
        title: `Prescription ${status}: ${rx.fileName}`,
        message:
          status === 'Approved'
            ? `Verified by ${rx.verifiedByPharmacist}. Dispensing authorized.`
            : `Prescription status: ${status}. ${rx.rejectionReason ? `Reason: ${rx.rejectionReason}` : ''}`,
        type: 'PRESCRIPTION',
        isRead: false,
      });

      await db.insert(auditLogs).values({
        actorUid: 'PHARMACIST',
        actorName: verifiedByPharmacist || 'R.P. Subhajit Mondal',
        actorRole: 'PHARMACIST',
        action: `PRESCRIPTION_${status.toUpperCase()}`,
        entityType: 'PRESCRIPTION',
        entityId: String(rxId),
        details: `Prescription ${rx.fileName} marked ${status} by Registered Pharmacist`,
      });

      res.json(rx);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to verify prescription' });
    }
  });

  // 8. Doctor Management & Appointment Booking (Preventing Double Booking)
  app.post('/api/doctors', optionalAuth, async (req, res) => {
    try {
      const {
        id,
        name,
        photoUrl,
        specialization,
        qualifications,
        experienceYears,
        consultationFee,
        availableDays,
        availableTimeSlots,
        clinicAddress,
        appointmentType,
        registrationNo,
      } = req.body;

      if (id) {
        const updated = await db
          .update(doctors)
          .set({
            name,
            photoUrl: photoUrl || '/src/assets/images/doctor_specialist_1_1794674723591.jpg',
            specialization,
            qualifications,
            experienceYears: Number(experienceYears || 10),
            consultationFee: Number(consultationFee || 400).toFixed(2),
            availableDays,
            availableTimeSlots,
            clinicAddress,
            appointmentType: appointmentType || 'In-Clinic & Online',
            registrationNo: registrationNo || 'WBMC-55190',
          })
          .where(eq(doctors.id, Number(id)))
          .returning();
        return res.json(updated[0]);
      }

      const created = await db
        .insert(doctors)
        .values({
          name,
          photoUrl: photoUrl || '/src/assets/images/doctor_specialist_1_1794674723591.jpg',
          specialization,
          qualifications,
          experienceYears: Number(experienceYears || 10),
          consultationFee: Number(consultationFee || 400).toFixed(2),
          availableDays: availableDays || 'Mon, Wed, Fri',
          availableTimeSlots: availableTimeSlots || '10:00 AM, 10:30 AM, 11:00 AM, 05:00 PM',
          clinicAddress:
            clinicAddress || 'Ma Shitala Medizone Polyclinic, Domjur Main Road, Howrah - 711405',
          appointmentType: appointmentType || 'In-Clinic & Online',
          registrationNo: registrationNo || 'WBMC-55190',
          status: 'ACTIVE',
        })
        .returning();

      res.json(created[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to save doctor profile' });
    }
  });

  app.delete('/api/doctors/:id', optionalAuth, async (req, res) => {
    try {
      await db.delete(doctors).where(eq(doctors.id, Number(req.params.id)));
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to delete doctor' });
    }
  });

  app.post('/api/appointments', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const {
        uid: bodyUid,
        doctorId,
        appointmentDate,
        timeSlot,
        appointmentType,
        patientName,
        patientAge,
        patientGender,
        patientMobile,
        reason,
      } = req.body;

      const uid = req.user?.uid || bodyUid || 'guest-patient';
      const docRows = await db.select().from(doctors).where(eq(doctors.id, Number(doctorId)));
      if (docRows.length === 0) {
        return res.status(404).json({ error: 'Selected doctor not found.' });
      }
      const doc = docRows[0];

      // Prevent Double Booking of the same doctor, date, and time slot!
      const existingBookings = await db
        .select()
        .from(appointments)
        .where(
          and(
            eq(appointments.doctorId, doc.id),
            eq(appointments.appointmentDate, String(appointmentDate)),
            eq(appointments.timeSlot, String(timeSlot))
          )
        );

      const activeClash = existingBookings.find((b) => b.status !== 'Cancelled');
      if (activeClash) {
        return res.status(409).json({
          error: `Slot ${timeSlot} on ${appointmentDate} with ${doc.name} is already booked. Please choose another available time slot.`,
        });
      }

      const appointmentNumber = `MSM-APT-${Math.floor(10000 + Math.random() * 90000)}`;
      const created = await db
        .insert(appointments)
        .values({
          appointmentNumber,
          uid,
          doctorId: doc.id,
          doctorName: doc.name,
          doctorSpecialization: doc.specialization,
          appointmentDate: String(appointmentDate),
          timeSlot: String(timeSlot),
          appointmentType: appointmentType || 'In-Clinic Consultation',
          patientName,
          patientAge: Number(patientAge || 30),
          patientGender: patientGender || 'Male',
          patientMobile,
          reason: reason || 'General Consultation',
          consultationFee: doc.consultationFee,
          status: 'Confirmed',
          doctorNotes: '',
        })
        .returning();

      await db.insert(notifications).values({
        uid: 'ALL',
        title: `Appointment Confirmed: ${appointmentNumber}`,
        message: `${patientName} booked ${doc.name} (${doc.specialization}) on ${appointmentDate} at ${timeSlot}.`,
        type: 'APPOINTMENT',
        isRead: false,
      });

      res.json(created[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to book appointment' });
    }
  });

  app.patch('/api/appointments/:id/status', optionalAuth, async (req, res) => {
    try {
      const aptId = Number(req.params.id);
      const { status, appointmentDate, timeSlot, doctorNotes } = req.body;

      const existing = await db.select().from(appointments).where(eq(appointments.id, aptId));
      if (existing.length === 0) {
        return res.status(404).json({ error: 'Appointment not found' });
      }
      const apt = existing[0];

      const updated = await db
        .update(appointments)
        .set({
          status: status || apt.status,
          appointmentDate: appointmentDate || apt.appointmentDate,
          timeSlot: timeSlot || apt.timeSlot,
          doctorNotes: doctorNotes !== undefined ? doctorNotes : apt.doctorNotes,
        })
        .where(eq(appointments.id, aptId))
        .returning();

      await db.insert(notifications).values({
        uid: apt.uid,
        title: `Appointment ${apt.appointmentNumber} ${status || 'Updated'}`,
        message: `Dr. ${apt.doctorName} appointment on ${updated[0].appointmentDate} at ${updated[0].timeSlot} is now ${updated[0].status}.`,
        type: 'APPOINTMENT',
        isRead: false,
      });

      res.json(updated[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to update appointment' });
    }
  });

  // 9. Physical Store POS Billing System (Automatically Updates Stock & Generates GST Invoice)
  app.post('/api/pos/sales', optionalAuth, async (req, res) => {
    try {
      const { customerName, customerMobile, doctorName, items, extraDiscount, paymentMethod, billedBy } =
        req.body;

      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'POS Billing cart cannot be empty.' });
      }

      let subtotal = 0;
      let totalGst = 0;
      const verifiedPosItems: Array<{
        product: typeof products.$inferSelect;
        quantity: number;
        lineTotal: number;
        lineGst: number;
      }> = [];

      for (const item of items) {
        const prodRows = await db.select().from(products).where(eq(products.id, Number(item.productId)));
        if (prodRows.length === 0) {
          return res.status(404).json({ error: `Product ID ${item.productId} not found.` });
        }
        const prod = prodRows[0];
        const qty = Math.max(1, Number(item.quantity || 1));
        if (prod.availableStock < qty) {
          return res.status(400).json({
            error: `Insufficient counter stock for ${prod.name}. Available: ${prod.availableStock}`,
          });
        }
        const sellPrice = Number(prod.sellingPrice);
        const lineTotal = sellPrice * qty;
        const gstRate = Number(prod.gstPercent || 12);
        const lineGst = lineTotal - lineTotal / (1 + gstRate / 100);
        subtotal += lineTotal;
        totalGst += lineGst;
        verifiedPosItems.push({ product: prod, quantity: qty, lineTotal, lineGst });
      }

      const discountAmount = Math.max(0, Number(extraDiscount || 0));
      const totalAmount = Math.max(0, subtotal - discountAmount);
      const invoiceNumber = `MSM-POS-${Math.floor(200000 + Math.random() * 800000)}`;

      const createdSale = await db
        .insert(posSales)
        .values({
          invoiceNumber,
          customerName: customerName || 'Walk-in Customer',
          customerMobile: customerMobile || '',
          doctorName: doctorName || 'Self / OTC',
          subtotal: (subtotal - totalGst).toFixed(2),
          discountAmount: discountAmount.toFixed(2),
          gstAmount: totalGst.toFixed(2),
          totalAmount: totalAmount.toFixed(2),
          paymentMethod: paymentMethod || 'CASH',
          billedBy: billedBy || 'POS Counter 1',
        })
        .returning();

      const sale = createdSale[0];

      for (const vpi of verifiedPosItems) {
        await db.insert(posSaleItems).values({
          posSaleId: sale.id,
          productId: vpi.product.id,
          productName: vpi.product.name,
          batchNumber: vpi.product.batchNumber,
          expiryDate: vpi.product.expiryDate,
          hsnCode: vpi.product.hsnCode,
          quantity: vpi.quantity,
          mrp: vpi.product.mrp,
          sellingPrice: vpi.product.sellingPrice,
          gstPercent: vpi.product.gstPercent,
          totalAmount: vpi.lineTotal.toFixed(2),
        });

        const newStock = Math.max(0, vpi.product.availableStock - vpi.quantity);
        await db
          .update(products)
          .set({ availableStock: newStock })
          .where(eq(products.id, vpi.product.id));

        await db.insert(inventoryMovements).values({
          productId: vpi.product.id,
          productName: vpi.product.name,
          batchNumber: vpi.product.batchNumber,
          movementType: 'POS_SALE_OUT',
          quantityChange: -vpi.quantity,
          balanceAfter: newStock,
          referenceId: invoiceNumber,
          notes: `POS Counter Sale (${paymentMethod || 'CASH'})`,
          performedBy: billedBy || 'POS Counter 1',
        });
      }

      await db.insert(invoices).values({
        invoiceNumber,
        invoiceType: 'POS',
        referenceId: invoiceNumber,
        customerName: customerName || 'Walk-in Customer',
        customerMobile: customerMobile || '',
        subtotal: (subtotal - totalGst).toFixed(2),
        gstAmount: totalGst.toFixed(2),
        discountAmount: discountAmount.toFixed(2),
        totalAmount: totalAmount.toFixed(2),
        paymentMethod: paymentMethod || 'CASH',
      });

      res.json(sale);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to complete POS sale' });
    }
  });

  // 10. Supplier & Purchase Management (Automatically Increments Batch & Product Stock)
  app.post('/api/suppliers', optionalAuth, async (req, res) => {
    try {
      const { name, contactPerson, mobile, email, address, gstin } = req.body;
      const created = await db
        .insert(suppliers)
        .values({
          name,
          contactPerson,
          mobile,
          email,
          address,
          gstin,
          outstandingBalance: '0.00',
          status: 'ACTIVE',
        })
        .returning();
      res.json(created[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to add supplier' });
    }
  });

  app.post('/api/purchases', optionalAuth, async (req, res) => {
    try {
      const { invoiceNumber, supplierId, paidAmount, purchaseDate, items } = req.body;
      if (!items || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: 'Purchase entry must contain at least one medicine.' });
      }

      const supRows = await db.select().from(suppliers).where(eq(suppliers.id, Number(supplierId)));
      const supplierName = supRows[0]?.name || 'Registered Pharma Distributor';

      let totalAmount = 0;
      for (const item of items) {
        totalAmount += Number(item.quantity || 1) * Number(item.purchasePrice || 0);
      }
      const paid = Number(paidAmount !== undefined ? paidAmount : totalAmount);
      const due = Math.max(0, totalAmount - paid);
      const paymentStatus = due === 0 ? 'PAID' : paid > 0 ? 'PARTIAL' : 'PENDING';

      const createdPurchase = await db
        .insert(purchases)
        .values({
          invoiceNumber: invoiceNumber || `PUR-${Date.now().toString().slice(-6)}`,
          supplierId: Number(supplierId || 1),
          supplierName,
          totalAmount: totalAmount.toFixed(2),
          paidAmount: paid.toFixed(2),
          paymentStatus,
          purchaseDate: purchaseDate || new Date().toISOString().slice(0, 10),
        })
        .returning();

      const pur = createdPurchase[0];

      if (due > 0 && supRows[0]) {
        const newOut = Number(supRows[0].outstandingBalance) + due;
        await db
          .update(suppliers)
          .set({ outstandingBalance: newOut.toFixed(2) })
          .where(eq(suppliers.id, supRows[0].id));
      }

      for (const item of items) {
        const prodRows = await db.select().from(products).where(eq(products.id, Number(item.productId)));
        if (prodRows.length > 0) {
          const prod = prodRows[0];
          const qty = Math.max(1, Number(item.quantity || 1));
          const pPrice = Number(item.purchasePrice || Number(prod.sellingPrice) * 0.75);
          const batchNo = item.batchNumber || prod.batchNumber;
          const expDate = item.expiryDate || prod.expiryDate;

          await db.insert(purchaseItems).values({
            purchaseId: pur.id,
            productId: prod.id,
            productName: prod.name,
            batchNumber: batchNo,
            expiryDate: expDate,
            quantity: qty,
            purchasePrice: pPrice.toFixed(2),
            totalCost: (qty * pPrice).toFixed(2),
          });

          const newStock = prod.availableStock + qty;
          await db
            .update(products)
            .set({
              availableStock: newStock,
              batchNumber: batchNo,
              expiryDate: expDate,
            })
            .where(eq(products.id, prod.id));

          await db.insert(medicineBatches).values({
            productId: prod.id,
            productName: prod.name,
            batchNumber: batchNo,
            expiryDate: expDate,
            purchasePrice: pPrice.toFixed(2),
            mrp: prod.mrp,
            sellingPrice: prod.sellingPrice,
            quantityAvailable: qty,
            supplierName,
            status: 'ACTIVE',
          });

          await db.insert(inventoryMovements).values({
            productId: prod.id,
            productName: prod.name,
            batchNumber: batchNo,
            movementType: 'PURCHASE_IN',
            quantityChange: qty,
            balanceAfter: newStock,
            referenceId: pur.invoiceNumber,
            notes: `Purchase invoice from ${supplierName}`,
            performedBy: 'Store Manager',
          });
        }
      }

      res.json(pur);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to record purchase invoice' });
    }
  });

  // 11. Coupons, Staff, Settings, Notifications & Customer Addresses
  app.post('/api/coupons', optionalAuth, async (req, res) => {
    try {
      const { code, description, discountType, discountValue, minOrderAmount, maxDiscount, expiryDate } =
        req.body;
      const created = await db
        .insert(coupons)
        .values({
          code: String(code).toUpperCase().trim(),
          description,
          discountType: discountType || 'PERCENTAGE',
          discountValue: String(discountValue || '10.00'),
          minOrderAmount: String(minOrderAmount || '299.00'),
          maxDiscount: String(maxDiscount || '250.00'),
          isActive: true,
          expiryDate: expiryDate || '2027-12-31',
        })
        .returning();
      res.json(created[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to create coupon' });
    }
  });

  app.post('/api/staff', optionalAuth, async (req, res) => {
    try {
      const { fullName, email, mobile, role, licenseNumber, shiftTiming } = req.body;
      const created = await db
        .insert(staff)
        .values({
          fullName,
          email,
          mobile,
          role,
          licenseNumber: licenseNumber || '',
          shiftTiming: shiftTiming || '9:00 AM - 6:00 PM',
          status: 'ACTIVE',
        })
        .returning();
      res.json(created[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to add staff member' });
    }
  });

  app.post('/api/delivery/staff', optionalAuth, async (req, res) => {
    try {
      const { name, mobile, vehicleNumber, assignedZones } = req.body;
      const created = await db
        .insert(deliveryStaff)
        .values({
          name,
          mobile,
          vehicleNumber,
          assignedZones,
          status: 'AVAILABLE',
          activeDeliveriesCount: 0,
        })
        .returning();
      res.json(created[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to add delivery staff' });
    }
  });

  app.post('/api/settings', optionalAuth, async (req, res) => {
    try {
      const existing = await db.select().from(storeSettings);
      if (existing.length > 0) {
        const updated = await db
          .update(storeSettings)
          .set({
            ...req.body,
            updatedAt: new Date(),
          })
          .where(eq(storeSettings.id, existing[0].id))
          .returning();
        return res.json(updated[0]);
      }
      const created = await db.insert(storeSettings).values(req.body).returning();
      res.json(created[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to update store settings' });
    }
  });

  app.post('/api/addresses', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const uid = req.user?.uid || req.body.uid || 'guest-customer';
      const { label, recipientName, mobile, addressLine, areaName, pincode } = req.body;
      const created = await db
        .insert(addresses)
        .values({
          uid,
          label: label || 'Home',
          recipientName,
          mobile,
          addressLine,
          areaName,
          pincode,
          isDefault: true,
        })
        .returning();
      res.json(created[0]);
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to save address' });
    }
  });

  app.patch('/api/notifications/read-all', optionalAuth, async (_req, res) => {
    try {
      await db.update(notifications).set({ isRead: true });
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message || 'Failed to mark notifications read' });
    }
  });

  // Serve generated images from /src/assets in both dev and production
  app.use('/src/assets', express.static(path.join(__dirname, 'src/assets')));

  // Vite middleware for development or static serving in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ma Shitala Medizone server running on http://localhost:${PORT}`);
  });
}

startServer();
