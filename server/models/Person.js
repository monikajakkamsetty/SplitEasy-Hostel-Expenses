import mongoose from 'mongoose';

const personSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Person name is required'],
      trim: true,
      maxlength: [50, 'Name must be 50 characters or fewer'],
    },
    nameLower: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },
  },
  { timestamps: true }
);

personSchema.pre('validate', function normalizeName(next) {
  if (typeof this.name === 'string') {
    this.name = this.name.trim().replace(/\s+/g, ' ');
    this.nameLower = this.name.toLowerCase();
  }
  next();
});

const Person = mongoose.models.Person || mongoose.model('Person', personSchema);
export default Person;
