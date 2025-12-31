import BranchTransfer from '../models/BranchTransfer.js';
import Product from '../models/Product.js';
import Warehouse from '../models/Warehouse.js';
import { sendSuccess, sendError } from '../utils/response.js';

export const getBranchTransfers = async (req, res) => {
  try {
    const { search, fromBranchId, toBranchId, status, startDate, endDate } = req.query;

    const query = {};

    if (fromBranchId) query.fromBranchId = fromBranchId;
    if (toBranchId) query.toBranchId = toBranchId;
    if (status) query.status = status;

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    const transfers = await BranchTransfer.find(query)
      .populate('fromBranchId', 'name')
      .populate('toBranchId', 'name')
      .populate('itemId', 'name')
      .sort({ createdAt: -1 });

    const formattedTransfers = transfers.map((t) => ({
      id: t._id,
      fromBranchId: t.fromBranchId._id,
      fromBranchName: t.fromBranchId.name,
      toBranchId: t.toBranchId._id,
      toBranchName: t.toBranchId.name,
      itemId: t.itemId._id,
      itemName: t.itemId.name,
      quantity: t.quantity,
      status: t.status,
      isPaid: t.isPaid,
      paidAt: t.paidAt,
      notes: t.notes,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt,
    }));

    sendSuccess(res, { transfers: formattedTransfers });
  } catch (error) {
    sendError(res, 'Failed to fetch transfers', 'FETCH_ERROR', 500);
  }
};

export const getTransferById = async (req, res) => {
  try {
    const transfer = await BranchTransfer.findById(req.params.id)
      .populate('fromBranchId', 'name')
      .populate('toBranchId', 'name')
      .populate('itemId', 'name');

    if (!transfer) {
      return sendError(res, 'Transfer not found', 'NOT_FOUND', 404);
    }

    sendSuccess(res, transfer);
  } catch (error) {
    sendError(res, 'Failed to fetch transfer', 'FETCH_ERROR', 500);
  }
};

export const createTransfer = async (req, res) => {
  try {
    const { fromBranchId, toBranchId, itemId, quantity, notes } = req.body;

    const product = await Product.findById(itemId);
    if (!product) {
      return sendError(res, 'Product not found', 'NOT_FOUND', 404);
    }

    if (product.warehouseId.toString() !== fromBranchId) {
      return sendError(res, 'Product not in source warehouse', 'INVALID_WAREHOUSE', 400);
    }

    if (product.stock < quantity) {
      return sendError(res, 'Insufficient stock', 'INSUFFICIENT_STOCK', 400);
    }

    const fromBranch = await Warehouse.findById(fromBranchId);
    const toBranch = await Warehouse.findById(toBranchId);

    const transfer = new BranchTransfer({
      fromBranchId,
      toBranchId,
      itemId,
      itemName: product.name,
      quantity,
      status: 'pending_approval',
      isPaid: false,
      notes,
    });

    await transfer.save();

    const populated = await BranchTransfer.findById(transfer._id)
      .populate('fromBranchId', 'name')
      .populate('toBranchId', 'name')
      .populate('itemId', 'name');

    sendSuccess(res, populated, 201);
  } catch (error) {
    sendError(res, 'Failed to create transfer', 'CREATE_ERROR', 500);
  }
};

export const updateTransferStatus = async (req, res) => {
  try {
    const { status, notes, isPaid } = req.body;
    const transfer = await BranchTransfer.findById(req.params.id)
      .populate('itemId');

    if (!transfer) {
      return sendError(res, 'Transfer not found', 'NOT_FOUND', 404);
    }

    if (status === 'approved' && transfer.status !== 'approved') {
      // Update stock
      const product = await Product.findById(transfer.itemId._id);
      
      // Deduct from source
      await Product.findByIdAndUpdate(transfer.itemId._id, {
        $inc: { stock: -transfer.quantity },
      });

      // Add to destination (if product exists there, otherwise create new entry)
      const destProduct = await Product.findOne({
        warehouseId: transfer.toBranchId,
        code: product.code,
      });

      if (destProduct) {
        await Product.findByIdAndUpdate(destProduct._id, {
          $inc: { stock: transfer.quantity },
        });
      } else {
        // Create new product entry in destination warehouse
        const newProduct = new Product({
          ...product.toObject(),
          _id: undefined,
          warehouseId: transfer.toBranchId,
          stock: transfer.quantity,
        });
        await newProduct.save();
      }
    }

    const updated = await BranchTransfer.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status,
          notes: notes || transfer.notes,
          isPaid: isPaid !== undefined ? isPaid : transfer.isPaid,
          paidAt: isPaid ? new Date() : transfer.paidAt,
        },
      },
      { new: true }
    )
      .populate('fromBranchId', 'name')
      .populate('toBranchId', 'name')
      .populate('itemId', 'name');

    sendSuccess(res, updated);
  } catch (error) {
    sendError(res, 'Failed to update transfer status', 'UPDATE_ERROR', 500);
  }
};

export const deleteTransfer = async (req, res) => {
  try {
    const transfer = await BranchTransfer.findByIdAndDelete(req.params.id);

    if (!transfer) {
      return sendError(res, 'Transfer not found', 'NOT_FOUND', 404);
    }

    sendSuccess(res, null);
  } catch (error) {
    sendError(res, 'Failed to delete transfer', 'DELETE_ERROR', 500);
  }
};

