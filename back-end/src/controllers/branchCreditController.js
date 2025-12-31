import BranchCredit from '../models/BranchCredit.js';
import Warehouse from '../models/Warehouse.js';
import { sendSuccess, sendError } from '../utils/response.js';

export const getBranchCredits = async (req, res) => {
  try {
    const { search, branchId, status, startDate, endDate } = req.query;

    const query = {};

    if (branchId) query.branchId = branchId;
    if (status) query.status = status;

    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    const credits = await BranchCredit.find(query)
      .populate('branchId', 'name')
      .sort({ createdAt: -1 });

    sendSuccess(res, { credits });
  } catch (error) {
    sendError(res, 'Failed to fetch credits', 'FETCH_ERROR', 500);
  }
};

export const getCreditById = async (req, res) => {
  try {
    const credit = await BranchCredit.findById(req.params.id).populate('branchId', 'name');

    if (!credit) {
      return sendError(res, 'Credit not found', 'NOT_FOUND', 404);
    }

    sendSuccess(res, credit);
  } catch (error) {
    sendError(res, 'Failed to fetch credit', 'FETCH_ERROR', 500);
  }
};

export const createCredit = async (req, res) => {
  try {
    const { branchId, amount, description, date, notes } = req.body;

    const branch = await Warehouse.findById(branchId);
    if (!branch) {
      return sendError(res, 'Branch not found', 'NOT_FOUND', 404);
    }

    const credit = new BranchCredit({
      branchId,
      branchName: branch.name,
      amount,
      paidAmount: 0,
      remainingAmount: amount,
      status: 'pending',
      description,
      date: date || new Date(),
      notes,
    });

    await credit.save();

    const populated = await BranchCredit.findById(credit._id).populate('branchId', 'name');

    sendSuccess(res, populated, 201);
  } catch (error) {
    sendError(res, 'Failed to create credit', 'CREATE_ERROR', 500);
  }
};

export const markCreditAsPaid = async (req, res) => {
  try {
    const { paymentAmount, paymentDate, notes } = req.body;
    const credit = await BranchCredit.findById(req.params.id);

    if (!credit) {
      return sendError(res, 'Credit not found', 'NOT_FOUND', 404);
    }

    const newPaidAmount = credit.paidAmount + paymentAmount;
    const newRemainingAmount = credit.amount - newPaidAmount;

    let newStatus = 'pending';
    if (newRemainingAmount === 0) {
      newStatus = 'paid';
    } else if (newPaidAmount > 0) {
      newStatus = 'partial';
    }

    const updated = await BranchCredit.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          paidAmount: newPaidAmount,
          remainingAmount: newRemainingAmount,
          status: newStatus,
          paidAt: paymentDate ? new Date(paymentDate) : new Date(),
          notes: notes || credit.notes,
        },
      },
      { new: true }
    ).populate('branchId', 'name');

    sendSuccess(res, updated);
  } catch (error) {
    sendError(res, 'Failed to update credit', 'UPDATE_ERROR', 500);
  }
};

export const deleteCredit = async (req, res) => {
  try {
    const credit = await BranchCredit.findByIdAndDelete(req.params.id);

    if (!credit) {
      return sendError(res, 'Credit not found', 'NOT_FOUND', 404);
    }

    sendSuccess(res, null);
  } catch (error) {
    sendError(res, 'Failed to delete credit', 'DELETE_ERROR', 500);
  }
};

