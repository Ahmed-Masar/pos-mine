import Warehouse from '../models/Warehouse.js';
import Product from '../models/Product.js';
import { sendSuccess, sendError } from '../utils/response.js';

export const getWarehouses = async (req, res) => {
  try {
    const { search } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { address: { $regex: search, $options: 'i' } },
      ];
    }

    const warehouses = await Warehouse.find(query).sort({ createdAt: -1 });

    sendSuccess(res, { warehouses });
  } catch (error) {
    sendError(res, 'Failed to fetch warehouses', 'FETCH_ERROR', 500);
  }
};

export const getWarehouseById = async (req, res) => {
  try {
    const warehouse = await Warehouse.findById(req.params.id);

    if (!warehouse) {
      return sendError(res, 'Warehouse not found', 'NOT_FOUND', 404);
    }

    const products = await Product.find({ warehouseId: warehouse._id });
    const lowStockProducts = products.filter((p) => p.stock <= p.minStockLevel);

    sendSuccess(res, {
      ...warehouse.toObject(),
      products,
      totalProducts: products.length,
      lowStockProducts: lowStockProducts.length,
    });
  } catch (error) {
    sendError(res, 'Failed to fetch warehouse', 'FETCH_ERROR', 500);
  }
};

export const createWarehouse = async (req, res) => {
  try {
    const warehouse = new Warehouse(req.body);
    await warehouse.save();

    sendSuccess(res, warehouse, 201);
  } catch (error) {
    sendError(res, 'Failed to create warehouse', 'CREATE_ERROR', 500);
  }
};

export const updateWarehouse = async (req, res) => {
  try {
    const warehouse = await Warehouse.findByIdAndUpdate(
      req.params.id,
      { $set: req.body },
      { new: true, runValidators: true }
    );

    if (!warehouse) {
      return sendError(res, 'Warehouse not found', 'NOT_FOUND', 404);
    }

    sendSuccess(res, warehouse);
  } catch (error) {
    sendError(res, 'Failed to update warehouse', 'UPDATE_ERROR', 500);
  }
};

export const deleteWarehouse = async (req, res) => {
  try {
    const warehouse = await Warehouse.findByIdAndDelete(req.params.id);

    if (!warehouse) {
      return sendError(res, 'Warehouse not found', 'NOT_FOUND', 404);
    }

    sendSuccess(res, null);
  } catch (error) {
    sendError(res, 'Failed to delete warehouse', 'DELETE_ERROR', 500);
  }
};

