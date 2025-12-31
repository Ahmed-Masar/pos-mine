# POS System Backend API

Backend API لنظام نقاط البيع (Point of Sale System) مبني على Node.js و Express و MongoDB.

## المتطلبات

- Node.js (v18 أو أحدث)
- MongoDB (محلي أو MongoDB Atlas)
- npm أو yarn

## التثبيت

1. تثبيت الحزم:
```bash
npm install
```

2. إنشاء ملف `.env`:
```bash
cp .env.example .env
```

3. تحديث ملف `.env` بالقيم المناسبة:
```env
PORT=3000
MONGODB_URI=mongodb://localhost:27017/pos_db
JWT_SECRET=your-secret-key
JWT_REFRESH_SECRET=your-refresh-secret-key
```

## التشغيل

### وضع التطوير:
```bash
npm run dev
```

### وضع الإنتاج:
```bash
npm run build
npm start
```

## API Endpoints

### Authentication
- `POST /api/auth/login` - تسجيل الدخول
- `POST /api/auth/logout` - تسجيل الخروج
- `GET /api/auth/me` - الحصول على المستخدم الحالي
- `POST /api/auth/refresh` - تحديث التوكن
- `PATCH /api/auth/change-password` - تغيير كلمة المرور

### Products
- `GET /api/products` - الحصول على جميع المنتجات
- `GET /api/products/:id` - الحصول على منتج محدد
- `POST /api/products` - إنشاء منتج جديد
- `PUT /api/products/:id` - تحديث منتج
- `DELETE /api/products/:id` - حذف منتج

### Customers
- `GET /api/customers` - الحصول على جميع العملاء
- `GET /api/customers/:id` - الحصول على عميل محدد
- `POST /api/customers` - إنشاء عميل جديد
- `PUT /api/customers/:id` - تحديث عميل
- `DELETE /api/customers/:id` - حذف عميل

### Invoices
- `GET /api/invoices` - الحصول على جميع الفواتير
- `GET /api/invoices/:id` - الحصول على فاتورة محددة
- `POST /api/invoices` - إنشاء فاتورة جديدة
- `PUT /api/invoices/:id` - تحديث فاتورة
- `DELETE /api/invoices/:id` - حذف فاتورة

### Warehouses
- `GET /api/warehouses` - الحصول على جميع المستودعات
- `GET /api/warehouses/:id` - الحصول على مستودع محدد
- `POST /api/warehouses` - إنشاء مستودع جديد
- `PUT /api/warehouses/:id` - تحديث مستودع
- `DELETE /api/warehouses/:id` - حذف مستودع

### Returns
- `GET /api/returns` - الحصول على جميع العوائد
- `GET /api/returns/:id` - الحصول على عائد محدد
- `POST /api/returns` - إنشاء عائد جديد
- `PATCH /api/returns/:id/status` - تحديث حالة العائد
- `DELETE /api/returns/:id` - حذف عائد

## البنية

```
src/
├── config/          # إعدادات قاعدة البيانات
├── controllers/     # Controllers للـ API endpoints
├── middleware/      # Middleware (auth, error handling)
├── models/          # Mongoose models
├── routes/          # API routes
├── utils/           # Utilities functions
└── server.js        # نقطة البداية للتطبيق
```

## الأمان

- JWT للمصادقة
- Bcrypt لتشفير كلمات المرور
- Express Validator للتحقق من البيانات
- CORS للحماية من الطلبات المتقاطعة

## ملاحظات

- جميع التواريخ بصيغة ISO 8601
- جميع المبالغ المالية بالدينار العراقي (IQD)
- دعم اللغة العربية في النصوص

