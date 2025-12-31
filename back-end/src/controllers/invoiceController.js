import Invoice from '../models/Invoice.js';
import Product from '../models/Product.js';
import { generateInvoiceNumber } from '../utils/generators.js';
import { sendSuccess, sendError, sendValidationError } from '../utils/response.js';
import { getPaginationParams, getPaginationResponse } from '../utils/pagination.js';
import { validationResult } from 'express-validator';

export const getInvoices = async (req, res) => {
  try {
    const { page, limit, skip } = getPaginationParams(req);
    const { search, customerId, startDate, endDate, sortBy, sortOrder } = req.query;

    const query = {};

    if (search) {
      query.$or = [
        { invoiceNumber: { $regex: search, $options: 'i' } },
      ];
    }

    if (customerId) {
      query.customerId = customerId;
    }

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const sort = {};
    if (sortBy) {
      sort[sortBy] = sortOrder === 'desc' ? -1 : 1;
    } else {
      sort.createdAt = -1;
    }

    const [invoices, total] = await Promise.all([
      Invoice.find(query)
        .populate('customerId', 'name phone email')
        .skip(skip)
        .limit(limit)
        .sort(sort),
      Invoice.countDocuments(query),
    ]);

    const formattedInvoices = invoices.map((invoice) => ({
      id: invoice._id,
      invoiceNumber: invoice.invoiceNumber,
      date: invoice.date,
      customer: invoice.customerId
        ? {
            id: invoice.customerId._id,
            name: invoice.customerId.name,
            phone: invoice.customerId.phone,
          }
        : null,
      items: invoice.items,
      subtotal: invoice.subtotal,
      tax: invoice.tax,
      taxAmount: invoice.taxAmount,
      discount: invoice.discount,
      total: invoice.total,
      paymentMethod: invoice.paymentMethod,
      paymentAmount: invoice.paymentAmount,
      change: invoice.change,
      notes: invoice.notes,
      createdAt: invoice.createdAt,
    }));

    sendSuccess(res, {
      invoices: formattedInvoices,
      pagination: getPaginationResponse(page, limit, total),
    });
  } catch (error) {
    sendError(res, 'Failed to fetch invoices', 'FETCH_ERROR', 500);
  }
};

export const getInvoiceById = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id).populate('customerId', 'name phone email');

    if (!invoice) {
      return sendError(res, 'Invoice not found', 'NOT_FOUND', 404);
    }

    sendSuccess(res, invoice);
  } catch (error) {
    sendError(res, 'Failed to fetch invoice', 'FETCH_ERROR', 500);
  }
};

export const createInvoice = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendValidationError(res, errors.mapped());
    }

    const { items, customerId, subtotal, tax, discount, paymentMethod, paymentAmount, notes } = req.body;

    // Validate stock availability and prepare items
    const invoiceItems = [];
    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return sendError(res, `Product ${item.productId} not found`, 'NOT_FOUND', 404);
      }

      if (product.stock < item.cartons) {
        return sendError(res, `Insufficient stock for product ${product.name}`, 'INSUFFICIENT_STOCK', 400);
      }

      invoiceItems.push({
        productId: product._id,
        productName: product.name,
        pricePerM2: product.pricePerM2,
        quantityM2: item.quantityM2,
        cartons: item.cartons,
        lineTotal: item.quantityM2 * product.pricePerM2,
      });
    }

    // Calculate totals
    const calculatedSubtotal = invoiceItems.reduce((sum, item) => sum + item.lineTotal, 0);
    const finalSubtotal = subtotal || calculatedSubtotal;
    const taxAmount = (finalSubtotal * tax) / 100;
    const total = finalSubtotal + taxAmount - (discount || 0);
    const change = paymentAmount - total;

    // Create invoice
    const invoice = new Invoice({
      invoiceNumber: generateInvoiceNumber(),
      date: req.body.date || new Date(),
      customerId: customerId || null,
      items: invoiceItems,
      subtotal: finalSubtotal,
      tax: tax || 0,
      taxAmount,
      discount: discount || 0,
      total,
      paymentMethod: paymentMethod || 'cash',
      paymentAmount,
      change: change > 0 ? change : 0,
      notes,
      createdById: req.user?.id,
    });

    await invoice.save();

    // Update product stock
    for (const item of items) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stock: -item.cartons },
      });
    }

    const populatedInvoice = await Invoice.findById(invoice._id).populate('customerId', 'name phone email');

    sendSuccess(res, populatedInvoice, 201);
  } catch (error) {
    sendError(res, 'Failed to create invoice', 'CREATE_ERROR', 500);
  }
};

export const updateInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);

    if (!invoice) {
      return sendError(res, 'Invoice not found', 'NOT_FOUND', 404);
    }

    // TODO: Handle stock updates if items change
    const updatedInvoice = await Invoice.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    ).populate('customerId', 'name phone email');

    sendSuccess(res, updatedInvoice);
  } catch (error) {
    sendError(res, 'Failed to update invoice', 'UPDATE_ERROR', 500);
  }
};

export const deleteInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);

    if (!invoice) {
      return sendError(res, 'Invoice not found', 'NOT_FOUND', 404);
    }

    // Restore stock
    for (const item of invoice.items) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stock: item.cartons },
      });
    }

    await Invoice.findByIdAndDelete(req.params.id);

    sendSuccess(res, null);
  } catch (error) {
    sendError(res, 'Failed to delete invoice', 'DELETE_ERROR', 500);
  }
};

