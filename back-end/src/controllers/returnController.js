import Return from '../models/Return.js';
import Invoice from '../models/Invoice.js';
import Product from '../models/Product.js';
import { generateReturnNumber } from '../utils/generators.js';
import { sendSuccess, sendError, sendValidationError } from '../utils/response.js';
import { getPaginationParams, getPaginationResponse } from '../utils/pagination.js';
import { validationResult } from 'express-validator';

export const getReturns = async (req, res) => {
  try {
    const { page, limit, skip } = getPaginationParams(req);
    const { search, status } = req.query;

    const query = {};

    if (search) {
      query.$or = [
        { returnNumber: { $regex: search, $options: 'i' } },
        { originalInvoiceNumber: { $regex: search, $options: 'i' } },
      ];
    }

    if (status) {
      query.status = status;
    }

    const [returns, total] = await Promise.all([
      Return.find(query)
        .populate('customerId', 'name phone')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      Return.countDocuments(query),
    ]);

    const formattedReturns = returns.map((ret) => ({
      id: ret._id,
      returnNumber: ret.returnNumber,
      date: ret.date,
      originalInvoiceId: ret.originalInvoiceId,
      originalInvoiceNumber: ret.originalInvoiceNumber,
      customer: ret.customerId
        ? {
            id: ret.customerId._id,
            name: ret.customerId.name,
            phone: ret.customerId.phone,
          }
        : null,
      items: ret.items,
      amount: ret.amount,
      status: ret.status,
      notes: ret.notes,
      createdAt: ret.createdAt,
    }));

    sendSuccess(res, {
      returns: formattedReturns,
      pagination: getPaginationResponse(page, limit, total),
    });
  } catch (error) {
    sendError(res, 'Failed to fetch returns', 'FETCH_ERROR', 500);
  }
};

export const getReturnById = async (req, res) => {
  try {
    const returnDoc = await Return.findById(req.params.id).populate('customerId', 'name phone');

    if (!returnDoc) {
      return sendError(res, 'Return not found', 'NOT_FOUND', 404);
    }

    sendSuccess(res, returnDoc);
  } catch (error) {
    sendError(res, 'Failed to fetch return', 'FETCH_ERROR', 500);
  }
};

export const createReturn = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return sendValidationError(res, errors.mapped());
    }

    const { originalInvoiceId, items, amount, status, notes } = req.body;

    const originalInvoice = await Invoice.findById(originalInvoiceId);
    if (!originalInvoice) {
      return sendError(res, 'Original invoice not found', 'NOT_FOUND', 404);
    }

    const returnItems = [];
    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return sendError(res, `Product ${item.productId} not found`, 'NOT_FOUND', 404);
      }

      returnItems.push({
        productId: product._id,
        productName: product.name,
        quantityM2: item.quantityM2,
        cartons: item.cartons,
        reason: item.reason,
      });
    }

    const returnDoc = new Return({
      returnNumber: generateReturnNumber(),
      date: req.body.date || new Date(),
      originalInvoiceId,
      originalInvoiceNumber: originalInvoice.invoiceNumber,
      customerId: originalInvoice.customerId,
      items: returnItems,
      amount: amount || 0,
      status: status || 'pending',
      notes,
      createdById: req.user?.id,
    });

    await returnDoc.save();

    // Restore stock
    for (const item of items) {
      await Product.findByIdAndUpdate(item.productId, {
        $inc: { stock: item.cartons },
      });
    }

    const populatedReturn = await Return.findById(returnDoc._id).populate('customerId', 'name phone');

    sendSuccess(res, populatedReturn, 201);
  } catch (error) {
    sendError(res, 'Failed to create return', 'CREATE_ERROR', 500);
  }
};

export const updateReturnStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const returnDoc = await Return.findByIdAndUpdate(
      req.params.id,
      { $set: { status } },
      { new: true }
    ).populate('customerId', 'name phone');

    if (!returnDoc) {
      return sendError(res, 'Return not found', 'NOT_FOUND', 404);
    }

    sendSuccess(res, returnDoc);
  } catch (error) {
    sendError(res, 'Failed to update return status', 'UPDATE_ERROR', 500);
  }
};

export const deleteReturn = async (req, res) => {
  try {
    const returnDoc = await Return.findById(req.params.id);

    if (!returnDoc) {
      return sendError(res, 'Return not found', 'NOT_FOUND', 404);
    }

    // Deduct stock back if return was completed
    if (returnDoc.status === 'completed') {
      for (const item of returnDoc.items) {
        await Product.findByIdAndUpdate(item.productId, {
          $inc: { stock: -item.cartons },
        });
      }
    }

    await Return.findByIdAndDelete(req.params.id);

    sendSuccess(res, null);
  } catch (error) {
    sendError(res, 'Failed to delete return', 'DELETE_ERROR', 500);
  }
};

