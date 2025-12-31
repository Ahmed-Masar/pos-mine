import DirectSale from '../models/DirectSale.js';
import Product from '../models/Product.js';
import Warehouse from '../models/Warehouse.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { getPaginationParams, getPaginationResponse } from '../utils/pagination.js';

export const getDirectSales = async (req, res) => {
  try {
    const { page, limit, skip } = getPaginationParams(req);
    const { branchId, itemId, startDate, endDate } = req.query;

    const query = {};

    if (branchId) query.branchId = branchId;
    if (itemId) query.itemId = itemId;

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const [sales, total] = await Promise.all([
      DirectSale.find(query)
        .populate('branchId', 'name')
        .populate('itemId', 'name')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      DirectSale.countDocuments(query),
    ]);

    const formattedSales = sales.map((sale) => ({
      id: sale._id,
      saleId: sale.saleId,
      branchId: sale.branchId._id,
      branchName: sale.branchId.name,
      itemId: sale.itemId._id,
      itemName: sale.itemId.name,
      quantity: sale.quantity,
      unitPrice: sale.unitPrice,
      totalPrice: sale.totalPrice,
      notes: sale.notes,
      date: sale.date,
      createdAt: sale.createdAt,
    }));

    sendSuccess(res, {
      sales: formattedSales,
      pagination: getPaginationResponse(page, limit, total),
    });
  } catch (error) {
    sendError(res, 'Failed to fetch direct sales', 'FETCH_ERROR', 500);
  }
};

export const createDirectSale = async (req, res) => {
  try {
    const { saleId, branchId, itemId, quantity, unitPrice, totalPrice, notes } = req.body;

    const product = await Product.findById(itemId);
    if (!product) {
      return sendError(res, 'Product not found', 'NOT_FOUND', 404);
    }

    const branch = await Warehouse.findById(branchId);
    if (!branch) {
      return sendError(res, 'Branch not found', 'NOT_FOUND', 404);
    }

    if (product.stock < quantity) {
      return sendError(res, 'Insufficient stock', 'INSUFFICIENT_STOCK', 400);
    }

    const calculatedTotal = quantity * unitPrice;
    const finalTotal = totalPrice || calculatedTotal;

    const sale = new DirectSale({
      saleId,
      branchId,
      branchName: branch.name,
      itemId,
      itemName: product.name,
      quantity,
      unitPrice,
      totalPrice: finalTotal,
      notes,
      date: req.body.date || new Date(),
    });

    await sale.save();

    // Update stock
    await Product.findByIdAndUpdate(itemId, {
      $inc: { stock: -quantity },
    });

    const populated = await DirectSale.findById(sale._id)
      .populate('branchId', 'name')
      .populate('itemId', 'name');

    sendSuccess(res, populated, 201);
  } catch (error) {
    sendError(res, 'Failed to create direct sale', 'CREATE_ERROR', 500);
  }
};

