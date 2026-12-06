import mongoose from 'mongoose';

const groupSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Group name is required'],
      trim: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Group owner is required'],
    },
    members: {
      type: [String],
      required: [true, 'Members list is required'],
      validate: {
        validator: function (val) {
          return Array.isArray(val) && val.length >= 2 && val.length <= 6;
        },
        message: 'A group must have between 2 and 6 members',
      },
    },
    settledPayments: {
      type: [
        {
          from: { type: String, required: true },
          to: { type: String, required: true },
          amount: { type: Number, required: true },
          paidAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const Group = mongoose.model('Group', groupSchema);
export default Group;
