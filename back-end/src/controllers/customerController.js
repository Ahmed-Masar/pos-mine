import Customer from '../models/Customer.js';
import Invoice from '../models/Invoice.js';
import { sendSuccess, sendError, sendValidationError } from '../utils/response.js';
import { getPaginationParams, getPaginationResponse } from '../utils/pagination.js';
import { validationResult } from 'express-validator';

export const getCustomers = async (req, res) => {
  try {
    const { page, limit, skip } = getPaginationParams(req);
    const { search } = req.query;

    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    const [customers, total] = await Promise.all([
      Customer.find(query).skip(skip).limit(limit).sort({ createdAt: -1 }),
      Customer.countDocuments(query),
    ]);

    sendSuccess(res, {
      customers,
      pagination: getPaginationResponse(page, limit, total),
    });
  } catch (error) {
    sendError(res, 'Failed to fetch customers', 'FETCH_ERROR', 500);
  }
};

export const getCustomerById = async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);

    if (!customer) {
      return sendError(res, 'Customer not found', 'NOT_FOUND', 404);
    }

    const invoices = await Invoice.find({ customerId: customer._id });
    const totalPurchases = invoices.reduce((sum, inv) => sum + inv.total, 0);
    const invoiceCount = invoices.length;
    const lastPurchaseDate = invoices.length > 0 
      ? invoices.sort((a, b) => b.date - a.date)[0].date 
      : null;

    sendSuccess(res, {
      ...customer.toObject(),
      invoices,
      totalPurchases,
      invoiceCount,
      lastPurchaseDate,
    });
  } catch (error) {
    sendError(res, 'Failed to fetch customer', 'FETCH_ERROR', 500);
  }
};

export const createCustomer = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendValidationError(res, errors.mapped());
    }

    const customer = new Customer(req.body);
    await customer.save();

    sendSuccess(res, customer, 201);
  } catch (error) {
    sendError(res, 'Failed to create customer', 'CREATE_ERROR', 500);
  }
};

export const updateCustomer = async (req, res) => {
  try {
    const customer = await Customer.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!customer) {
      return sendError(res, 'Customer not found', 'NOT_FOUND', 404);
    }

    sendSuccess(res, customer);
  } catch (error) {
    sendError(res, 'Failed to update customer', 'UPDATE_ERROR', 500);
  }
};

export const deleteCustomer = async (req, res) => {
  try {
    const customer = await Customer.findByIdAndDelete(req.params.id);

    if (!customer) {
      return sendError(res, 'Customer not found', 'NOT_FOUND', 404);
    }

    sendSuccess(res, null);
  } catch (error) {
    sendError(res, 'Failed to delete customer', 'DELETE_ERROR', 500);
  }
};

