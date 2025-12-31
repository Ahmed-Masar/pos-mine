import Transaction from '../models/Transaction.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { getPaginationParams, getPaginationResponse } from '../utils/pagination.js';

export const getFinanceOverview = async (req, res) => {
  try {
    const { startDate, endDate, branchId } = req.query;
    
    const query = {};
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }
    if (branchId) query.branchId = branchId;

    const transactions = await Transaction.find(query).populate('branchId', 'name');

    const revenue = {
      total: 0,
      subscriptions: 0,
      services: 0,
      other: 0,
    };

    const expenses = {
      total: 0,
      salaries: 0,
      rent: 0,
      utilities: 0,
      other: 0,
    };

    transactions.forEach((t) => {
      if (t.type === 'income') {
        revenue.total += t.amount;
        if (t.category === 'subscription') revenue.subscriptions += t.amount;
        else if (t.category === 'service') revenue.services += t.amount;
        else revenue.other += t.amount;
      } else if (t.type === 'expense') {
        expenses.total += t.amount;
        if (t.category === 'salary') expenses.salaries += t.amount;
        else if (t.category === 'rent') expenses.rent += t.amount;
        else if (t.category === 'utility') expenses.utilities += t.amount;
        else expenses.other += t.amount;
      }
    });

    const profit = {
      total: revenue.total - expenses.total,
      percentage: revenue.total > 0 ? ((revenue.total - expenses.total) / revenue.total) * 100 : 0,
    };

    sendSuccess(res, {
      period: {
        startDate: startDate || null,
        endDate: endDate || null,
        granularity: 'monthly',
      },
      revenue,
      expenses,
      profit,
      invoices: {
        count: 0, // TODO: Calculate from invoices
        totalAmount: revenue.total,
      },
      charts: {
        monthly: [], // TODO: Implement chart data
        halfYearly: [],
        yearly: [],
      },
    });
  } catch (error) {
    sendError(res, 'Failed to fetch finance overview', 'FETCH_ERROR', 500);
  }
};

export const getTransactions = async (req, res) => {
  try {
    const { page, limit, skip } = getPaginationParams(req);
    const { type, category, startDate, endDate, branchId } = req.query;

    const query = {};

    if (type) query.type = type;
    if (category) query.category = category;
    if (branchId) query.branchId = branchId;

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const [transactions, total] = await Promise.all([
      Transaction.find(query)
        .populate('branchId', 'name')
        .populate('createdById', 'name email')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      Transaction.countDocuments(query),
    ]);

    const formattedTransactions = transactions.map((t) => ({
      id: t._id,
      type: t.type,
      category: t.category,
      amount: t.amount,
      description: t.description,
      details: t.details,
      date: t.date,
      branchId: t.branchId?._id,
      branchName: t.branchId?.name,
      employeeId: t.employeeId,
      employeeName: t.employeeName,
      paymentMethod: t.paymentMethod,
      notes: t.notes,
      createdBy: t.createdById?._id,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    }));

    sendSuccess(res, {
      transactions: formattedTransactions,
      pagination: getPaginationResponse(page, limit, total),
    });
  } catch (error) {
    sendError(res, 'Failed to fetch transactions', 'FETCH_ERROR', 500);
  }
};

export const createTransaction = async (req, res) => {
  try {
    const transaction = new Transaction({
      ...req.body,
      createdById: req.user.id,
      date: req.body.date || new Date(),
    });
    await transaction.save();

    const populated = await Transaction.findById(transaction._id)
      .populate('branchId', 'name')
      .populate('createdById', 'name email');

    sendSuccess(res, populated, 201);
  } catch (error) {
    sendError(res, 'Failed to create transaction', 'CREATE_ERROR', 500);
  }
};

export const updateTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    )
      .populate('branchId', 'name')
      .populate('createdById', 'name email');

    if (!transaction) {
      return sendError(res, 'Transaction not found', 'NOT_FOUND', 404);
    }

    sendSuccess(res, transaction);
  } catch (error) {
    sendError(res, 'Failed to update transaction', 'UPDATE_ERROR', 500);
  }
};

export const deleteTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findByIdAndDelete(req.params.id);

    if (!transaction) {
      return sendError(res, 'Transaction not found', 'NOT_FOUND', 404);
    }

    sendSuccess(res, null);
  } catch (error) {
    sendError(res, 'Failed to delete transaction', 'DELETE_ERROR', 500);
  }
};

