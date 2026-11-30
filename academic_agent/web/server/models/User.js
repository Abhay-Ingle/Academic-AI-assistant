const mongoose = require("mongoose");

const profileSchema = new mongoose.Schema(
  {
    university: { type: String, trim: true, maxlength: 120, default: "" },
    program: { type: String, trim: true, maxlength: 120, default: "" },
    yearOfStudy: { type: String, trim: true, maxlength: 40, default: "" },
    interests: { type: String, trim: true, maxlength: 500, default: "" },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: { type: String, required: true, select: false },
    profile: { type: profileSchema, default: () => ({}) },
  },
  { timestamps: true },
);

module.exports = mongoose.model("User", userSchema);
