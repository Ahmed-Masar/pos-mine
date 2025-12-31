import Invoice from '../models/Invoice.js';
import Product from '../models/Product.js';
import Customer from '../models/Customer.js';
import { sendSuccess, sendError } from '../utils/response.js';

export const getSalesReport = async (req, res) => {
  try {
    const { startDate, endDate, customerId, branchId } = req.query;

    const query = {};
    if (customerId) query.customerId = customerId;
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const invoices = await Invoice.find(query).populate('customerId', 'name');

    const totalSales = invoices.reduce((sum, inv) => sum + inv.total, 0);
    const totalInvoices = invoices.length;
    const averageInvoice = totalInvoices > 0 ? totalSales / totalInvoices : 0;

    const uniqueCustomers = new Set(invoices.map((inv) => inv.customerId?._id?.toString()).filter(Boolean));
    const totalCustomers = uniqueCustomers.size;

    // Daily sales
    const dailySalesMap = {};
    invoices.forEach((inv) => {
      const date = inv.date.toISOString().split('T')[0];
      if (!dailySalesMap[date]) {
        dailySalesMap[date] = { sales: 0, invoices: 0 };
      }
      dailySalesMap[date].sales += inv.total;
      dailySalesMap[date].invoices += 1;
    });

    const dailySales = Object.entries(dailySalesMap).map(([date, data]) => ({
      date,
      sales: data.sales,
      invoices: data.invoices,
    }));

    // Top products
    const productMap = {};
    invoices.forEach((inv) => {
      inv.items.forEach((item) => {
        const productId = item.productId.toString();
        if (!productMap[productId]) {
          productMap[productId] = {
            productId,
            productName: item.productName,
            quantity: 0,
            revenue: 0,
          };
        }
        productMap[productId].quantity += item.cartons;
        productMap[productId].revenue += item.lineTotal;
      });
    });

    const topProducts = Object.values(productMap)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    // Top customers
    const customerMap = {};
    invoices.forEach((inv) => {
      if (inv.customerId) {
        const customerId = inv.customerId._id.toString();
        if (!customerMap[customerId]) {
          customerMap[customerId] = {
            customerId,
            customerName: inv.customerId.name,
            totalPurchases: 0,
            invoiceCount: 0,
          };
        }
        customerMap[customerId].totalPurchases += inv.total;
        customerMap[customerId].invoiceCount += 1;
      }
    });

    const topCustomers = Object.values(customerMap)
      .sort((a, b) => b.totalPurchases - a.totalPurchases)
      .slice(0, 10);

    sendSuccess(res, {
      summary: {
        totalSales,
        totalInvoices,
        averageInvoice,
        totalCustomers,
      },
      dailySales,
      topProducts,
      topCustomers,
    });
  } catch (error) {
    sendError(res, 'Failed to generate sales report', 'REPORT_ERROR', 500);
  }
};

export const getInventoryReport = async (req, res) => {
  try {
    const { warehouseId, categoryId, lowStock } = req.query;

    const query = {};
    if (warehouseId) query.warehouseId = warehouseId;
    if (categoryId) query.categoryId = categoryId;

    const products = await Product.find(query)
      .populate('categoryId', 'id _id name description status')
      .populate('warehouseId', 'id _id name');

    const totalProducts = products.length;
    const totalValue = products.reduce((sum, p) => sum + p.stock * p.pricePerM2 * p.m2PerCarton, 0);
    const lowStockProducts = products.filter((p) => p.stock <= p.minStockLevel);
    const lowStockCount = lowStockProducts.length;

    let filteredProducts = products;
    if (lowStock === 'true') {
      filteredProducts = lowStockProducts;
    }

    const formattedProducts = filteredProducts.map((p) => ({
      productId: p._id,
      productName: p.name,
      stock: p.stock,
      minStockLevel: p.minStockLevel,
      value: p.stock * p.pricePerM2 * p.m2PerCarton,
      status: p.stock <= p.minStockLevel ? 'low' : 'normal',
    }));

    sendSuccess(res, {
      summary: {
        totalProducts,
        totalValue,
        lowStockCount,
      },
      products: formattedProducts,
    });
  } catch (error) {
    sendError(res, 'Failed to generate inventory report', 'REPORT_ERROR', 500);
  }
};

export const exportReport = async (req, res) => {
  try {
    const { type, startDate, endDate, format } = req.query;

    // TODO: Implement PDF/Excel export
    sendError(res, 'Export functionality not yet implemented', 'NOT_IMPLEMENTED', 501);
  } catch (error) {
    sendError(res, 'Failed to export report', 'EXPORT_ERROR', 500);
  }
};

