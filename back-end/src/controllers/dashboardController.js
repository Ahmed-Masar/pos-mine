import Invoice from '../models/Invoice.js';
import Product from '../models/Product.js';
import Customer from '../models/Customer.js';
import Transaction from '../models/Transaction.js';
import Activity from '../models/Activity.js';
import Alert from '../models/Alert.js';
import { sendSuccess, sendError } from '../utils/response.js';

export const getDashboardStats = async (req, res) => {
  try {
    const { period, startDate, endDate, branchId } = req.query;

    let dateFilter = {};
    if (startDate && endDate) {
      dateFilter = {
        date: {
          $gte: new Date(startDate),
          $lte: new Date(endDate),
        },
      };
    } else if (period) {
      const now = new Date();
      let start = new Date();
      if (period === '3months') {
        start.setMonth(now.getMonth() - 3);
      } else if (period === '6months') {
        start.setMonth(now.getMonth() - 6);
      } else if (period === 'year') {
        start.setFullYear(now.getFullYear() - 1);
      }
      dateFilter = {
        date: {
          $gte: start,
          $lte: now,
        },
      };
    }

    // Sales
    const salesQuery = { ...dateFilter };
    const invoices = await Invoice.find(salesQuery);
    const totalSales = invoices.reduce((sum, inv) => sum + inv.total, 0);
    const previousPeriodSales = 0; // TODO: Calculate previous period
    const salesGrowth = previousPeriodSales > 0 
      ? ((totalSales - previousPeriodSales) / previousPeriodSales) * 100 
      : 0;

    // Products
    const products = await Product.find();
    const activeProducts = products.filter((p) => p.status === 'active');
    const lowStockProducts = products.filter((p) => p.stock <= p.minStockLevel);

    // Customers
    const customers = await Customer.find();
    const newCustomers = await Customer.find({
      createdAt: dateFilter.date || { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
    });
    const customerGrowth = 0; // TODO: Calculate

    // Revenue
    const revenueQuery = { ...dateFilter, type: 'income' };
    if (branchId) revenueQuery.branchId = branchId;
    const revenueTransactions = await Transaction.find(revenueQuery);
    const totalRevenue = revenueTransactions.reduce((sum, t) => sum + t.amount, 0);

    const expenseQuery = { ...dateFilter, type: 'expense' };
    if (branchId) expenseQuery.branchId = branchId;
    const expenseTransactions = await Transaction.find(expenseQuery);
    const totalExpenses = expenseTransactions.reduce((sum, t) => sum + t.amount, 0);

    const profit = totalRevenue - totalExpenses;
    const revenueGrowth = 0; // TODO: Calculate

    sendSuccess(res, {
      sales: {
        total: totalSales,
        growth: salesGrowth,
        trend: salesGrowth > 0 ? 'up' : salesGrowth < 0 ? 'down' : 'stable',
      },
      products: {
        total: products.length,
        active: activeProducts.length,
        lowStock: lowStockProducts.length,
      },
      customers: {
        total: customers.length,
        new: newCustomers.length,
        growth: customerGrowth,
      },
      revenue: {
        total: totalRevenue,
        growth: revenueGrowth,
        expenses: totalExpenses,
        profit,
      },
    });
  } catch (error) {
    sendError(res, 'Failed to fetch dashboard stats', 'FETCH_ERROR', 500);
  }
};

export const getDashboardInsights = async (req, res) => {
  try {
    const { period } = req.query;

    const products = await Product.find();
    const lowStockCount = products.filter((p) => p.stock <= p.minStockLevel).length;

    const insights = [];
    if (lowStockCount > 0) {
      insights.push({
        type: 'warning',
        title: 'Low Stock Alert',
        message: `${lowStockCount} products are below minimum stock level`,
        action: 'warehouse',
      });
    }

    sendSuccess(res, {
      insights,
      trends: {
        sales: 'increasing',
        customers: 'stable',
        revenue: 'increasing',
      },
    });
  } catch (error) {
    sendError(res, 'Failed to fetch insights', 'FETCH_ERROR', 500);
  }
};

export const getDashboardActivities = async (req, res) => {
  try {
    const { limit = 10, type } = req.query;

    const query = {};
    if (type && type !== 'all') {
      query.type = type;
    }

    const activities = await Activity.find(query)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    const formatted = activities.map((a) => ({
      id: a._id,
      type: a.type,
      description: a.description,
      date: a.date,
      user: a.userId?.name || 'System',
      metadata: a.metadata ? JSON.parse(a.metadata) : {},
    }));

    sendSuccess(res, { activities: formatted });
  } catch (error) {
    sendError(res, 'Failed to fetch activities', 'FETCH_ERROR', 500);
  }
};

export const getDashboardAlerts = async (req, res) => {
  try {
    const { status = 'all', limit = 10 } = req.query;

    const query = {};
    if (status !== 'all') {
      query.status = status;
    }

    const alerts = await Alert.find(query)
      .sort({ createdAt: -1 })
      .limit(parseInt(limit));

    sendSuccess(res, { alerts });
  } catch (error) {
    sendError(res, 'Failed to fetch alerts', 'FETCH_ERROR', 500);
  }
};

