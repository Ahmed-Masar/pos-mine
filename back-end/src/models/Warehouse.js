import mongoose from 'mongoose';

const WarehouseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    address: {
      type: String,
      required: true,
    },
    phone: {
      type: String,
      required: true,
    },
    notes: { 
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.model('Warehouse', WarehouseSchema);

